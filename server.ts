import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { runValidatedSafetyCheck } from './server/drugDatabase.ts';
import {
  analyzeLabReportWithGemini,
  explainVerifiedMedicinesWithGemini,
  extractPrescriptionWithGemini,
  generateSpeechWithGemini,
} from './server/gemini.ts';
import {
  authenticateUser,
  clearUserDocuments,
  createUserAccount,
  deleteDocumentRecord,
  deleteMedicationForUser,
  deleteReminderForUser,
  deleteUserAndData,
  getCaregiverSharedPatients,
  getUserById,
  getUserWorkspace,
  saveDocumentRecord,
  saveInteractionCheckForUser,
  saveLabReportForUser,
  saveMedicationsForUser,
  signSessionToken,
  updateMedicationForUser,
  updateUserProfile,
  upsertCaregiverGrant,
  upsertReminderForUser,
  verifySessionToken,
} from './server/store.ts';
import type {
  CaregiverAccess,
  LabReport,
  LanguageCode,
  MedicalDocument,
  Medication,
  Reminder,
} from './src/types.ts';

dotenv.config();

interface AuthedRequest extends Request {
  auth?: { uid: string; email: string };
}

const ALLOWED_UPLOAD_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/pdf',
]);

const ALLOWED_LANGUAGES = new Set<LanguageCode>(['en', 'ta', 'hi']);

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const decoded = verifySessionToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const user = getUserById(decoded.uid);
  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  req.auth = { uid: user.userId, email: user.email };
  next();
}

function normalizeMime(mimeType: string): string {
  const lower = String(mimeType || '').toLowerCase().trim();
  if (lower === 'image/jpg') return 'image/jpeg';
  return lower;
}

function sanitizeBase64Payload(dataUrlOrBase64: string): string {
  if (!dataUrlOrBase64 || typeof dataUrlOrBase64 !== 'string') return '';
  const commaIdx = dataUrlOrBase64.indexOf(',');
  if (dataUrlOrBase64.startsWith('data:') && commaIdx !== -1) {
    return dataUrlOrBase64.slice(commaIdx + 1).trim();
  }
  return dataUrlOrBase64.trim();
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  // ---------------------------------------------------------------------------
  // Authentication Routes
  // ---------------------------------------------------------------------------
  app.post('/api/auth/signup', (req, res) => {
    try {
      const { name, email, password, preferredLanguage } = req.body || {};
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
        res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
        return;
      }
      if (
        typeof email !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
        return;
      }
      const lang: LanguageCode = ALLOWED_LANGUAGES.has(preferredLanguage)
        ? preferredLanguage
        : 'en';
      const user = createUserAccount(name, email, password, lang);
      const token = signSessionToken(user.userId, user.email);
      res.status(201).json({ user, token });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to create account.';
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const user = authenticateUser(email, password);
    if (!user) {
      res.status(401).json({ error: 'Incorrect email or password.' });
      return;
    }
    const token = signSessionToken(user.userId, user.email);
    res.json({ user, token });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = getUserById(req.auth!.uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const { name, preferredLanguage, preferences } = req.body || {};
    const updates: Parameters<typeof updateUserProfile>[1] = {};
    if (typeof name === 'string' && name.trim().length >= 2 && name.trim().length <= 80) {
      updates.name = name.trim();
    }
    if (ALLOWED_LANGUAGES.has(preferredLanguage)) {
      updates.preferredLanguage = preferredLanguage;
    }
    if (preferences && typeof preferences === 'object') {
      updates.preferences = {
        notificationsEnabled: Boolean(preferences.notificationsEnabled),
        voiceSpeed:
          typeof preferences.voiceSpeed === 'number' &&
          preferences.voiceSpeed >= 0.75 &&
          preferences.voiceSpeed <= 1.5
            ? preferences.voiceSpeed
            : 1,
        largeTextMode: Boolean(preferences.largeTextMode),
        highContrastMode: Boolean(preferences.highContrastMode),
        consentDataProcessing: Boolean(preferences.consentDataProcessing ?? true),
      };
    }
    const updated = updateUserProfile(req.auth!.uid, updates);
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: updated });
  });

  app.delete('/api/auth/account', requireAuth, (req: AuthedRequest, res) => {
    deleteUserAndData(req.auth!.uid);
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Authenticated User Workspace & Persistence Routes
  // ---------------------------------------------------------------------------
  app.get('/api/data/workspace', requireAuth, (req: AuthedRequest, res) => {
    const workspace = getUserWorkspace(req.auth!.uid);
    const sharedWithMe = getCaregiverSharedPatients(req.auth!.email);
    res.json({ ...workspace, sharedWithMe });
  });

  app.post('/api/data/documents', requireAuth, (req: AuthedRequest, res) => {
    const body = req.body as Partial<MedicalDocument>;
    if (!body?.fileName || !body?.documentType) {
      res.status(400).json({ error: 'Document filename and type are required.' });
      return;
    }
    const docRecord: MedicalDocument = {
      documentId: body.documentId || `doc_${crypto.randomUUID()}`,
      userId: req.auth!.uid,
      fileName: String(body.fileName).slice(0, 180),
      documentType: body.documentType === 'lab_report' ? 'lab_report' : 'prescription',
      mimeType: String(body.mimeType || 'application/octet-stream').slice(0, 80),
      uploadDate: body.uploadDate || new Date().toISOString(),
      processingStatus: body.processingStatus || 'verified',
      summary: String(body.summary || '').slice(0, 1000),
      prescriberInfo: body.prescriberInfo ? String(body.prescriberInfo).slice(0, 180) : undefined,
      reportDate: body.reportDate ? String(body.reportDate).slice(0, 80) : undefined,
      associatedRecordIds: Array.isArray(body.associatedRecordIds)
        ? body.associatedRecordIds.slice(0, 40).map(String)
        : [],
      previewDataUrl:
        typeof body.previewDataUrl === 'string' && body.previewDataUrl.length < 4_000_000
          ? body.previewDataUrl
          : undefined,
    };
    saveDocumentRecord(docRecord);
    res.status(201).json({ document: docRecord });
  });

  app.delete('/api/data/documents/:documentId', requireAuth, (req: AuthedRequest, res) => {
    deleteDocumentRecord(req.auth!.uid, String(req.params.documentId));
    res.json({ ok: true });
  });

  app.delete('/api/data/documents', requireAuth, (req: AuthedRequest, res) => {
    clearUserDocuments(req.auth!.uid);
    res.json({ ok: true });
  });

  app.post('/api/data/medications', requireAuth, (req: AuthedRequest, res) => {
    const items = Array.isArray(req.body?.medications) ? req.body.medications : [];
    if (items.length === 0) {
      res.status(400).json({ error: 'At least one verified medication is required.' });
      return;
    }
    const sanitized: Medication[] = items.slice(0, 25).map((m: Partial<Medication>) => ({
      medicationId: m.medicationId || `med_${crypto.randomUUID()}`,
      userId: req.auth!.uid,
      medicineName: String(m.medicineName || '').slice(0, 150),
      activeIngredient: String(m.activeIngredient || '').slice(0, 150),
      strength: String(m.strength || '').slice(0, 60),
      dosage: String(m.dosage || '').slice(0, 100),
      frequency: String(m.frequency || '').slice(0, 100),
      duration: String(m.duration || '').slice(0, 80),
      prescribedInstructions: String(m.prescribedInstructions || '').slice(0, 400),
      generalPurpose: String(m.generalPurpose || '').slice(0, 400),
      simpleExplanation: String(m.simpleExplanation || '').slice(0, 1000),
      startDate: String(m.startDate || new Date().toISOString().slice(0, 10)),
      endDate: String(m.endDate || ''),
      confirmationStatus: m.confirmationStatus === 'completed' ? 'completed' : 'confirmed',
      sourceDocumentId: String(m.sourceDocumentId || 'manual'),
      prescriberName: m.prescriberName ? String(m.prescriberName).slice(0, 120) : undefined,
      language: ALLOWED_LANGUAGES.has(m.language as LanguageCode)
        ? (m.language as LanguageCode)
        : 'en',
    }));
    saveMedicationsForUser(req.auth!.uid, sanitized);
    res.status(201).json({ medications: sanitized });
  });

  app.patch('/api/data/medications/:medicationId', requireAuth, (req: AuthedRequest, res) => {
    const updated = updateMedicationForUser(
      req.auth!.uid,
      String(req.params.medicationId),
      req.body || {}
    );
    if (!updated) {
      res.status(404).json({ error: 'Medication not found.' });
      return;
    }
    res.json({ medication: updated });
  });

  app.delete('/api/data/medications/:medicationId', requireAuth, (req: AuthedRequest, res) => {
    deleteMedicationForUser(req.auth!.uid, String(req.params.medicationId));
    res.json({ ok: true });
  });

  app.post('/api/data/lab-reports', requireAuth, (req: AuthedRequest, res) => {
    const body = req.body as Partial<LabReport>;
    if (!body || !Array.isArray(body.tests)) {
      res.status(400).json({ error: 'Valid lab report tests are required.' });
      return;
    }
    const report: LabReport = {
      reportId: body.reportId || `lab_${crypto.randomUUID()}`,
      userId: req.auth!.uid,
      documentId: String(body.documentId || ''),
      reportDate: String(body.reportDate || ''),
      labName: String(body.labName || ''),
      language: ALLOWED_LANGUAGES.has(body.language as LanguageCode)
        ? (body.language as LanguageCode)
        : 'en',
      tests: body.tests.slice(0, 60),
      generalSummary: String(body.generalSummary || ''),
      createdAt: body.createdAt || new Date().toISOString(),
    };
    saveLabReportForUser(report);
    res.status(201).json({ report });
  });

  app.post('/api/data/reminders', requireAuth, (req: AuthedRequest, res) => {
    const body = req.body as Partial<Reminder>;
    if (!body?.medicineName || !body?.reminderTime || !body?.userConfirmedSchedule) {
      res.status(400).json({
        error: 'Medicine name, reminder time, and explicit schedule confirmation are required.',
      });
      return;
    }
    const reminder: Reminder = {
      reminderId: body.reminderId || `rem_${crypto.randomUUID()}`,
      userId: req.auth!.uid,
      medicationId: String(body.medicationId || ''),
      medicineName: String(body.medicineName).slice(0, 140),
      dosage: String(body.dosage || '').slice(0, 100),
      prescribedFrequency: String(body.prescribedFrequency || '').slice(0, 100),
      duration: String(body.duration || '').slice(0, 80),
      reminderTime: String(body.reminderTime).slice(0, 20),
      userConfirmedSchedule: Boolean(body.userConfirmedSchedule),
      status: body.status === 'paused' ? 'paused' : 'active',
      logs: Array.isArray(body.logs) ? body.logs.slice(0, 90) : [],
    };
    upsertReminderForUser(req.auth!.uid, reminder);
    res.status(201).json({ reminder });
  });

  app.delete('/api/data/reminders/:reminderId', requireAuth, (req: AuthedRequest, res) => {
    deleteReminderForUser(req.auth!.uid, String(req.params.reminderId));
    res.json({ ok: true });
  });

  app.post('/api/data/caregiver-access', requireAuth, (req: AuthedRequest, res) => {
    const user = getUserById(req.auth!.uid);
    if (!user) {
      res.status(404).json({ error: 'Patient account not found.' });
      return;
    }
    const { accessId, caregiverEmail, caregiverName, relationship, permissions, consentStatus } =
      req.body || {};
    if (
      typeof caregiverEmail !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(caregiverEmail.trim())
    ) {
      res.status(400).json({ error: 'Please enter a valid caregiver email address.' });
      return;
    }
    const grant: CaregiverAccess = {
      accessId: accessId || `cg_${crypto.randomUUID()}`,
      patientId: user.userId,
      patientName: user.name,
      patientEmail: user.email,
      caregiverEmail: caregiverEmail.trim().toLowerCase(),
      caregiverName: String(caregiverName || 'Caregiver').trim().slice(0, 80),
      relationship: String(relationship || 'Family Caregiver').trim().slice(0, 60),
      permissions: {
        medications: Boolean(permissions?.medications),
        reminders: Boolean(permissions?.reminders),
        documents: Boolean(permissions?.documents),
        safetyAlerts: Boolean(permissions?.safetyAlerts),
      },
      consentStatus: consentStatus === 'revoked' ? 'revoked' : 'active',
      grantedAt: new Date().toISOString(),
    };
    upsertCaregiverGrant(grant);
    res.status(201).json({ caregiverAccess: grant });
  });

  // ---------------------------------------------------------------------------
  // AI Prescription & Lab Analysis Routes (Server-Side Gemini API)
  // ---------------------------------------------------------------------------
  app.post('/api/ai/analyze-prescription', async (req, res) => {
    try {
      const { fileData, mimeType } = req.body || {};
      const normalizedMime = normalizeMime(mimeType);
      if (!ALLOWED_UPLOAD_MIMES.has(normalizedMime)) {
        res.status(400).json({
          error: 'Unsupported file type. Please upload a JPG, JPEG, PNG, or PDF file.',
        });
        return;
      }
      const base64 = sanitizeBase64Payload(fileData);
      if (!base64 || base64.length > 16_000_000) {
        res.status(400).json({
          error: 'File is empty or exceeds the maximum 12MB upload size.',
        });
        return;
      }

      const extraction = await extractPrescriptionWithGemini(base64, normalizedMime);
      res.json({ extraction });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to analyze prescription document.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/explain-prescription', async (req, res) => {
    try {
      const { medicines, language } = req.body || {};
      if (!Array.isArray(medicines) || medicines.length === 0) {
        res.status(400).json({ error: 'Verified medicines are required for explanation.' });
        return;
      }
      const lang: LanguageCode = ALLOWED_LANGUAGES.has(language) ? language : 'en';
      const explanations = await explainVerifiedMedicinesWithGemini(medicines, lang);
      res.json({ explanations });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to prepare medicine explanations.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/analyze-lab-report', async (req, res) => {
    try {
      const { fileData, mimeType, language } = req.body || {};
      const normalizedMime = normalizeMime(mimeType);
      if (!ALLOWED_UPLOAD_MIMES.has(normalizedMime)) {
        res.status(400).json({
          error: 'Unsupported file type. Please upload a JPG, JPEG, PNG, or PDF file.',
        });
        return;
      }
      const base64 = sanitizeBase64Payload(fileData);
      if (!base64 || base64.length > 16_000_000) {
        res.status(400).json({
          error: 'File is empty or exceeds the maximum 12MB upload size.',
        });
        return;
      }
      const lang: LanguageCode = ALLOWED_LANGUAGES.has(language) ? language : 'en';
      const report = await analyzeLabReportWithGemini(base64, normalizedMime, lang);
      res.json({ report });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to analyze laboratory report.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/tts', async (req, res) => {
    try {
      const { text, language } = req.body || {};
      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Text is required for speech output.' });
        return;
      }
      const lang: LanguageCode = ALLOWED_LANGUAGES.has(language) ? language : 'en';
      const speech = await generateSpeechWithGemini(text.slice(0, 2200), lang);
      res.json({ available: true, ...speech });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Cloud speech generation is unavailable.';
      res.status(200).json({ available: false, reason: message });
    }
  });

  // ---------------------------------------------------------------------------
  // Validated Medication Safety & Drug Interaction Checker
  // ---------------------------------------------------------------------------
  app.post('/api/safety/check', (req: AuthedRequest, res) => {
    const { medications, persist } = req.body || {};
    if (!Array.isArray(medications)) {
      res.status(400).json({ error: 'Medications array is required.' });
      return;
    }

    const checkOutput = runValidatedSafetyCheck(medications as Medication[]);
    const checkRecord = {
      checkId: `chk_${crypto.randomUUID()}`,
      userId: 'current',
      checkedMedicines: (medications as Medication[])
        .filter((m) => m.confirmationStatus === 'confirmed')
        .map((m) => `${m.medicineName}${m.strength ? ` ${m.strength}` : ''}`),
      ...checkOutput,
      checkedAt: new Date().toISOString(),
    };

    const header = req.headers.authorization;
    if (persist && header?.startsWith('Bearer ')) {
      const decoded = verifySessionToken(header.slice('Bearer '.length).trim());
      if (decoded) {
        saveInteractionCheckForUser({ ...checkRecord, userId: decoded.uid });
      }
    }

    res.json({ check: checkRecord });
  });

  // ---------------------------------------------------------------------------
  // Vite Dev Middleware / Production Static Assets
  // ---------------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MediSamjho server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MediSamjho server:', err);
  process.exit(1);
});
