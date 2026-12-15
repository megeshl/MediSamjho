import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  CaregiverAccess,
  InteractionCheck,
  LabReport,
  MedicalDocument,
  Medication,
  Reminder,
  UserPreferences,
  UserProfile,
} from '../src/types.ts';

interface StoredUser extends UserProfile {
  passwordHash: string;
  passwordSalt: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  medicalDocuments: MedicalDocument[];
  medications: Medication[];
  labReports: LabReport[];
  interactionChecks: InteractionCheck[];
  reminders: Reminder[];
  caregiverAccess: CaregiverAccess[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'medisamjho-store.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function ensureDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const empty: DatabaseSchema = {
      users: [],
      medicalDocuments: [],
      medications: [],
      labReports: [],
      interactionChecks: [],
      reminders: [],
      caregiverAccess: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(empty, null, 2), 'utf-8');
    return empty;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      users: parsed.users || [],
      medicalDocuments: parsed.medicalDocuments || [],
      medications: parsed.medications || [],
      labReports: parsed.labReports || [],
      interactionChecks: parsed.interactionChecks || [],
      reminders: parsed.reminders || [],
      caregiverAccess: parsed.caregiverAccess || [],
    };
  } catch {
    const fallback: DatabaseSchema = {
      users: [],
      medicalDocuments: [],
      medications: [],
      labReports: [],
      interactionChecks: [],
      reminders: [],
      caregiverAccess: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

function saveDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signSessionToken(userId: string, email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: userId,
      email,
      iat: Date.now(),
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): { uid: string; email: string } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid: string;
      email: string;
      exp: number;
    };
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) return null;
    return { uid: parsed.uid, email: parsed.email };
  } catch {
    return null;
  }
}

export const defaultPreferences: UserPreferences = {
  notificationsEnabled: false,
  voiceSpeed: 1,
  largeTextMode: false,
  highContrastMode: false,
  consentDataProcessing: true,
};

export function createUserAccount(
  name: string,
  email: string,
  password: string,
  preferredLanguage: 'en' | 'ta' | 'hi'
): UserProfile {
  const db = ensureDb();
  const normalizedEmail = email.trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('An account with this email already exists.');
  }
  const { hash, salt } = hashPassword(password);
  const user: StoredUser = {
    userId: `usr_${crypto.randomUUID()}`,
    name: name.trim(),
    email: normalizedEmail,
    preferredLanguage,
    preferences: { ...defaultPreferences },
    createdAt: new Date().toISOString(),
    passwordHash: hash,
    passwordSalt: salt,
  };
  db.users.push(user);
  saveDb(db);
  return sanitizeUser(user);
}

export function authenticateUser(email: string, password: string): UserProfile | null {
  const db = ensureDb();
  const normalizedEmail = email.trim().toLowerCase();
  const found = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!found) return null;
  if (!verifyPassword(password, found.passwordHash, found.passwordSalt)) return null;
  return sanitizeUser(found);
}

export function getUserById(userId: string): UserProfile | null {
  const db = ensureDb();
  const found = db.users.find((u) => u.userId === userId);
  return found ? sanitizeUser(found) : null;
}

export function updateUserProfile(
  userId: string,
  updates: Partial<Pick<UserProfile, 'name' | 'preferredLanguage' | 'preferences'>>
): UserProfile | null {
  const db = ensureDb();
  const idx = db.users.findIndex((u) => u.userId === userId);
  if (idx === -1) return null;
  if (typeof updates.name === 'string' && updates.name.trim()) {
    db.users[idx].name = updates.name.trim();
  }
  if (updates.preferredLanguage) {
    db.users[idx].preferredLanguage = updates.preferredLanguage;
  }
  if (updates.preferences) {
    db.users[idx].preferences = {
      ...db.users[idx].preferences,
      ...updates.preferences,
    };
  }
  saveDb(db);
  return sanitizeUser(db.users[idx]);
}

export function deleteUserAndData(userId: string): void {
  const db = ensureDb();
  db.users = db.users.filter((u) => u.userId !== userId);
  db.medicalDocuments = db.medicalDocuments.filter((d) => d.userId !== userId);
  db.medications = db.medications.filter((m) => m.userId !== userId);
  db.labReports = db.labReports.filter((r) => r.userId !== userId);
  db.interactionChecks = db.interactionChecks.filter((c) => c.userId !== userId);
  db.reminders = db.reminders.filter((r) => r.userId !== userId);
  db.caregiverAccess = db.caregiverAccess.filter((c) => c.patientId !== userId);
  saveDb(db);
}

export function getUserWorkspace(userId: string) {
  const db = ensureDb();
  return {
    medicalDocuments: db.medicalDocuments.filter((d) => d.userId === userId),
    medications: db.medications.filter((m) => m.userId === userId),
    labReports: db.labReports.filter((r) => r.userId === userId),
    interactionChecks: db.interactionChecks.filter((c) => c.userId === userId),
    reminders: db.reminders.filter((r) => r.userId === userId),
    caregiverAccess: db.caregiverAccess.filter((c) => c.patientId === userId),
  };
}

export function saveDocumentRecord(doc: MedicalDocument): void {
  const db = ensureDb();
  db.medicalDocuments = [doc, ...db.medicalDocuments.filter((d) => d.documentId !== doc.documentId)];
  saveDb(db);
}

export function deleteDocumentRecord(userId: string, documentId: string): void {
  const db = ensureDb();
  db.medicalDocuments = db.medicalDocuments.filter(
    (d) => !(d.userId === userId && d.documentId === documentId)
  );
  saveDb(db);
}

export function clearUserDocuments(userId: string): void {
  const db = ensureDb();
  db.medicalDocuments = db.medicalDocuments.filter((d) => d.userId !== userId);
  saveDb(db);
}

export function saveMedicationsForUser(userId: string, meds: Medication[]): void {
  const db = ensureDb();
  for (const med of meds) {
    if (med.userId !== userId) continue;
    const idx = db.medications.findIndex(
      (m) => m.medicationId === med.medicationId && m.userId === userId
    );
    if (idx >= 0) {
      db.medications[idx] = med;
    } else {
      db.medications.unshift(med);
    }
  }
  saveDb(db);
}

export function updateMedicationForUser(
  userId: string,
  medicationId: string,
  updates: Partial<Medication>
): Medication | null {
  const db = ensureDb();
  const idx = db.medications.findIndex(
    (m) => m.userId === userId && m.medicationId === medicationId
  );
  if (idx === -1) return null;
  db.medications[idx] = { ...db.medications[idx], ...updates, userId, medicationId };
  saveDb(db);
  return db.medications[idx];
}

export function deleteMedicationForUser(userId: string, medicationId: string): void {
  const db = ensureDb();
  db.medications = db.medications.filter(
    (m) => !(m.userId === userId && m.medicationId === medicationId)
  );
  saveDb(db);
}

export function saveLabReportForUser(report: LabReport): void {
  const db = ensureDb();
  db.labReports = [report, ...db.labReports.filter((r) => r.reportId !== report.reportId)];
  saveDb(db);
}

export function saveInteractionCheckForUser(check: InteractionCheck): void {
  const db = ensureDb();
  db.interactionChecks = [
    check,
    ...db.interactionChecks.filter((c) => c.checkId !== check.checkId),
  ].slice(0, 25);
  saveDb(db);
}

export function upsertReminderForUser(userId: string, reminder: Reminder): void {
  const db = ensureDb();
  if (reminder.userId !== userId) return;
  const idx = db.reminders.findIndex(
    (r) => r.userId === userId && r.reminderId === reminder.reminderId
  );
  if (idx >= 0) {
    db.reminders[idx] = reminder;
  } else {
    db.reminders.unshift(reminder);
  }
  saveDb(db);
}

export function deleteReminderForUser(userId: string, reminderId: string): void {
  const db = ensureDb();
  db.reminders = db.reminders.filter(
    (r) => !(r.userId === userId && r.reminderId === reminderId)
  );
  saveDb(db);
}

export function upsertCaregiverGrant(grant: CaregiverAccess): void {
  const db = ensureDb();
  const idx = db.caregiverAccess.findIndex((c) => c.accessId === grant.accessId);
  if (idx >= 0) {
    db.caregiverAccess[idx] = grant;
  } else {
    db.caregiverAccess.unshift(grant);
  }
  saveDb(db);
}

export function getCaregiverSharedPatients(caregiverEmail: string) {
  const db = ensureDb();
  const normalized = caregiverEmail.trim().toLowerCase();
  const activeGrants = db.caregiverAccess.filter(
    (c) => c.caregiverEmail.toLowerCase() === normalized && c.consentStatus === 'active'
  );
  return activeGrants.map((grant) => ({
    grant,
    medications: grant.permissions.medications
      ? db.medications.filter((m) => m.userId === grant.patientId)
      : [],
    reminders: grant.permissions.reminders
      ? db.reminders.filter((r) => r.userId === grant.patientId)
      : [],
    medicalDocuments: grant.permissions.documents
      ? db.medicalDocuments.filter((d) => d.userId === grant.patientId)
      : [],
    interactionChecks: grant.permissions.safetyAlerts
      ? db.interactionChecks.filter((c) => c.userId === grant.patientId)
      : [],
  }));
}

function sanitizeUser(u: StoredUser): UserProfile {
  return {
    userId: u.userId,
    name: u.name,
    email: u.email,
    preferredLanguage: u.preferredLanguage,
    preferences: u.preferences,
    createdAt: u.createdAt,
  };
}
