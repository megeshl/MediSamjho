import { GoogleGenAI } from '@google/genai';
import type {
  ExtractedMedicineDraft,
  LabReport,
  LanguageCode,
  MedicineExplanation,
  PrescriptionExtractionResult,
} from '../src/types.ts';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Please configure it in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getAudioClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Please configure it in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  ta: 'Tamil (தமிழ்)',
  hi: 'Hindi (हिन्दी)',
};

export async function extractPrescriptionWithGemini(
  base64Data: string,
  mimeType: string
): Promise<PrescriptionExtractionResult> {
  const ai = getClient();
  const blockType = mimeType === 'application/pdf' ? 'document' : 'image';

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    store: false,
    system_instruction: `You are a careful medical prescription OCR and structured extraction assistant.
CRITICAL SAFETY RULES:
1. Extract ONLY what is visibly written on the prescription. NEVER invent, guess, or fill in missing medicine names, strengths, dosages, frequencies, durations, or instructions.
2. If handwriting is illegible, smudged, cut off, or ambiguous for any field, leave that field as "" or "Unclear" and set needsVerification=true and unclearReason="Unable to confidently identify this information. Please verify with your doctor or pharmacist."
3. If the entire prescription is illegible or not a medical prescription, set overallConfidence="low" and explain clearly in unclearNotes.
4. Identify the active ingredient ONLY when clearly known from the visible generic/salt name or unambiguous standard formulation; otherwise leave activeIngredient="".`,
    input: [
      {
        type: blockType,
        mime_type: mimeType,
        data: base64Data,
      },
      {
        type: 'text',
        text: 'Extract all prescription details and medicines from this document into the required JSON structure. Preserve exact strengths, dosages, frequencies, and instructions without guessing missing values.',
      },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          prescriberName: { type: 'string' },
          clinicName: { type: 'string' },
          prescriptionDate: { type: 'string' },
          overallConfidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          unclearNotes: { type: 'string' },
          medicines: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                medicineName: { type: 'string' },
                activeIngredient: { type: 'string' },
                strength: { type: 'string' },
                dosage: { type: 'string' },
                frequency: { type: 'string' },
                duration: { type: 'string' },
                instructions: { type: 'string' },
                confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
                needsVerification: { type: 'boolean' },
                unclearReason: { type: 'string' },
              },
              required: [
                'medicineName',
                'activeIngredient',
                'strength',
                'dosage',
                'frequency',
                'duration',
                'instructions',
                'confidence',
                'needsVerification',
                'unclearReason',
              ],
            },
          },
        },
        required: [
          'prescriberName',
          'clinicName',
          'prescriptionDate',
          'overallConfidence',
          'unclearNotes',
          'medicines',
        ],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty response while reading the prescription.');
  }

  const parsed = JSON.parse(rawText) as Omit<PrescriptionExtractionResult, 'medicines'> & {
    medicines: Array<Omit<ExtractedMedicineDraft, 'id' | 'userConfirmed'>>;
  };

  return {
    prescriberName: parsed.prescriberName || '',
    clinicName: parsed.clinicName || '',
    prescriptionDate: parsed.prescriptionDate || '',
    overallConfidence: parsed.overallConfidence || 'medium',
    unclearNotes: parsed.unclearNotes || '',
    medicines: (parsed.medicines || []).map((m, index) => {
      const missingCore =
        !m.medicineName?.trim() || !m.dosage?.trim() || !m.frequency?.trim();
      const flagged = m.needsVerification || m.confidence !== 'high' || missingCore;
      return {
        id: `draft_${Date.now()}_${index}`,
        medicineName: m.medicineName || 'Unclear medicine name',
        activeIngredient: m.activeIngredient || '',
        strength: m.strength || '',
        dosage: m.dosage || '',
        frequency: m.frequency || '',
        duration: m.duration || '',
        instructions: m.instructions || '',
        confidence: m.confidence || 'low',
        needsVerification: flagged,
        unclearReason: flagged
          ? m.unclearReason ||
            'Unable to confidently identify this information. Please verify with your doctor or pharmacist.'
          : '',
        userConfirmed: false,
      };
    }),
  };
}

export async function explainVerifiedMedicinesWithGemini(
  medicines: Array<{
    id: string;
    medicineName: string;
    activeIngredient: string;
    strength: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions: string;
  }>,
  language: LanguageCode
): Promise<MedicineExplanation[]> {
  const ai = getClient();
  const targetLang = LANGUAGE_LABELS[language];

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    store: false,
    system_instruction: `You are MediSamjho, a patient-friendly healthcare information assistant writing in ${targetLang}.
STRICT SAFETY RULES:
1. Explain verified prescription instructions in simple, warm, everyday ${targetLang} vocabulary suitable for elderly patients and families.
2. Preserve the EXACT verified dosage, frequency, and instructions. NEVER recommend changing a dose, stopping a medicine, or taking a different treatment.
3. NEVER diagnose diseases. Describe only the general purpose of the medicine (e.g., "commonly used to help manage blood sugar" or "helps lower blood pressure").
4. If any field (strength, duration, or instructions) is blank or marked unclear, explicitly state that the patient should confirm that detail with their doctor or pharmacist rather than guessing.
5. Translate medical abbreviations (e.g., BD, OD, HS, PC, AC) into plain everyday meaning while preserving the exact instruction.`,
    input: `Please generate simple-language patient explanations in ${targetLang} for these user-verified medicines:\n${JSON.stringify(
      medicines,
      null,
      2
    )}`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            medicineId: { type: 'string' },
            medicineName: { type: 'string' },
            generalPurpose: { type: 'string' },
            simpleExplanation: { type: 'string' },
            instructionMeaning: { type: 'string' },
            importantWarnings: { type: 'string' },
          },
          required: [
            'medicineId',
            'medicineName',
            'generalPurpose',
            'simpleExplanation',
            'instructionMeaning',
            'importantWarnings',
          ],
        },
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty response while preparing explanations.');
  }

  const parsed = JSON.parse(rawText) as Array<Omit<MedicineExplanation, 'language'>>;
  return parsed.map((item) => ({
    ...item,
    language,
  }));
}

export async function analyzeLabReportWithGemini(
  base64Data: string,
  mimeType: string,
  language: LanguageCode
): Promise<Omit<LabReport, 'reportId' | 'userId' | 'documentId' | 'createdAt'>> {
  const ai = getClient();
  const blockType = mimeType === 'application/pdf' ? 'document' : 'image';
  const targetLang = LANGUAGE_LABELS[language];

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    store: false,
    system_instruction: `You are MediSamjho, a patient-friendly laboratory report explanation assistant responding in ${targetLang}.
CRITICAL SAFETY RULES:
1. Extract testName, measuredValue, unit, laboratory-supplied referenceRange, and reportDate ONLY from the document.
2. NEVER apply generic reference ranges when the laboratory report does not supply one. If referenceRange or unit is missing, leave it as "Not supplied in report", set rangeStatus="unverified", and explain the limitation in missingInfoNote.
3. Use rangeStatus="within_range", "below_range", or "above_range" ONLY by comparing measuredValue against the referenceRange explicitly supplied on this report.
4. Use rangeStatus="critical" ONLY when the laboratory report itself explicitly marks a critical flag (criticalFlagProvidedInReport=true).
5. NEVER diagnose any disease. Provide simple, calm educational explanations in ${targetLang} of what each test measures and encourage discussing results with a qualified doctor.`,
    input: [
      {
        type: blockType,
        mime_type: mimeType,
        data: base64Data,
      },
      {
        type: 'text',
        text: `Extract all laboratory test results from this report and explain each test simply in ${targetLang} following all safety rules.`,
      },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          reportDate: { type: 'string' },
          labName: { type: 'string' },
          generalSummary: { type: 'string' },
          tests: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                testName: { type: 'string' },
                measuredValue: { type: 'string' },
                unit: { type: 'string' },
                referenceRange: { type: 'string' },
                rangeStatus: {
                  type: 'string',
                  enum: ['within_range', 'below_range', 'above_range', 'critical', 'unverified'],
                },
                criticalFlagProvidedInReport: { type: 'boolean' },
                simpleExplanation: { type: 'string' },
                educationalNote: { type: 'string' },
                missingInfoNote: { type: 'string' },
              },
              required: [
                'testName',
                'measuredValue',
                'unit',
                'referenceRange',
                'rangeStatus',
                'criticalFlagProvidedInReport',
                'simpleExplanation',
                'educationalNote',
                'missingInfoNote',
              ],
            },
          },
        },
        required: ['reportDate', 'labName', 'generalSummary', 'tests'],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty response while analyzing the lab report.');
  }

  const parsed = JSON.parse(rawText) as {
    reportDate: string;
    labName: string;
    generalSummary: string;
    tests: Array<{
      testName: string;
      measuredValue: string;
      unit: string;
      referenceRange: string;
      rangeStatus: 'within_range' | 'below_range' | 'above_range' | 'critical' | 'unverified';
      criticalFlagProvidedInReport: boolean;
      simpleExplanation: string;
      educationalNote: string;
      missingInfoNote: string;
    }>;
  };

  return {
    reportDate: parsed.reportDate || 'Date not listed',
    labName: parsed.labName || 'Laboratory name not listed',
    language,
    generalSummary: parsed.generalSummary || '',
    tests: (parsed.tests || []).map((t, index) => {
      const safeStatus =
        t.rangeStatus === 'critical' && !t.criticalFlagProvidedInReport
          ? 'above_range'
          : t.rangeStatus;
      return {
        testId: `test_${Date.now()}_${index}`,
        testName: t.testName,
        measuredValue: t.measuredValue,
        unit: t.unit || 'Not supplied',
        referenceRange: t.referenceRange || 'Not supplied in report',
        rangeStatus:
          !t.referenceRange || t.referenceRange.toLowerCase().includes('not supplied')
            ? 'unverified'
            : safeStatus,
        criticalFlagProvidedInReport: Boolean(t.criticalFlagProvidedInReport),
        simpleExplanation: t.simpleExplanation,
        educationalNote: t.educationalNote,
        missingInfoNote: t.missingInfoNote || '',
      };
    }),
  };
}

export async function generateSpeechWithGemini(
  text: string,
  language: LanguageCode
): Promise<{ audioBase64: string; mimeType: string }> {
  const audioAi = getAudioClient();
  const bcp47 = language === 'ta' ? 'ta-IN' : language === 'hi' ? 'hi-IN' : 'en-US';

  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text,
        annotations: [
          {
            type: 'speech_metadata',
            style: 'Warm, calm, clear, patient-friendly healthcare assistant pacing',
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: bcp47,
          voice: 'Kore',
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('Speech synthesis returned no audio data.');
  }

  return {
    audioBase64: audio.data,
    mimeType: audio.mime_type || 'audio/wav',
  };
}
