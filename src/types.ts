export type LanguageCode = 'en' | 'ta' | 'hi';

export type NavigationTab =
  | 'dashboard'
  | 'prescription-analyzer'
  | 'lab-analyzer'
  | 'medication-safety'
  | 'my-medicines'
  | 'reminders'
  | 'caregiver'
  | 'history'
  | 'settings';

export interface UserPreferences {
  notificationsEnabled: boolean;
  voiceSpeed: number;
  largeTextMode: boolean;
  highContrastMode: boolean;
  consentDataProcessing: boolean;
}

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  preferredLanguage: LanguageCode;
  preferences: UserPreferences;
  createdAt: string;
}

export interface MedicalDocument {
  documentId: string;
  userId: string;
  fileName: string;
  documentType: 'prescription' | 'lab_report';
  mimeType: string;
  uploadDate: string;
  processingStatus: 'verified' | 'needs_review' | 'analyzed';
  summary: string;
  prescriberInfo?: string;
  reportDate?: string;
  associatedRecordIds: string[];
  previewDataUrl?: string;
}

export interface ExtractedMedicineDraft {
  id: string;
  medicineName: string;
  activeIngredient: string;
  strength: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
  confidence: 'high' | 'medium' | 'low';
  needsVerification: boolean;
  unclearReason?: string;
  userConfirmed: boolean;
}

export interface PrescriptionExtractionResult {
  prescriberName: string;
  clinicName: string;
  prescriptionDate: string;
  overallConfidence: 'high' | 'medium' | 'low';
  unclearNotes: string;
  medicines: ExtractedMedicineDraft[];
}

export interface MedicineExplanation {
  medicineId: string;
  medicineName: string;
  generalPurpose: string;
  simpleExplanation: string;
  instructionMeaning: string;
  importantWarnings: string;
  language: LanguageCode;
}

export interface Medication {
  medicationId: string;
  userId: string;
  medicineName: string;
  activeIngredient: string;
  strength: string;
  dosage: string;
  frequency: string;
  duration: string;
  prescribedInstructions: string;
  generalPurpose: string;
  simpleExplanation: string;
  startDate: string;
  endDate: string;
  confirmationStatus: 'confirmed' | 'completed';
  sourceDocumentId: string;
  prescriberName?: string;
  language?: LanguageCode;
}

export type LabRangeStatus =
  | 'within_range'
  | 'below_range'
  | 'above_range'
  | 'critical'
  | 'unverified';

export interface LabTestItem {
  testId: string;
  testName: string;
  measuredValue: string;
  unit: string;
  referenceRange: string;
  rangeStatus: LabRangeStatus;
  criticalFlagProvidedInReport: boolean;
  simpleExplanation: string;
  educationalNote: string;
  missingInfoNote?: string;
}

export interface LabReport {
  reportId: string;
  userId: string;
  documentId: string;
  reportDate: string;
  labName: string;
  language: LanguageCode;
  tests: LabTestItem[];
  generalSummary: string;
  createdAt: string;
}

export type InteractionCategory = 'RED' | 'AMBER' | 'GREEN' | 'UNVERIFIED';

export interface InteractionResultItem {
  pairId: string;
  medicineA: string;
  medicineB: string;
  ingredientA: string;
  ingredientB: string;
  category: InteractionCategory;
  type: 'duplicate_ingredient' | 'drug_interaction' | 'no_interaction_found' | 'unverified';
  severityClassification: string;
  description: string;
  source: string;
  recommendedNextStep: string;
  isSimulatedExample?: boolean;
}

export interface DuplicateIngredientAlert {
  ingredient: string;
  medicines: string[];
  description: string;
  recommendedNextStep: string;
}

export interface InteractionCheck {
  checkId: string;
  userId: string;
  checkedMedicines: string[];
  duplicates: DuplicateIngredientAlert[];
  results: InteractionResultItem[];
  dataSource: string;
  checkedAt: string;
}

export interface ReminderLog {
  logId: string;
  date: string;
  time: string;
  status: 'taken' | 'skipped';
}

export interface Reminder {
  reminderId: string;
  userId: string;
  medicationId: string;
  medicineName: string;
  dosage: string;
  prescribedFrequency: string;
  duration: string;
  reminderTime: string;
  userConfirmedSchedule: boolean;
  status: 'active' | 'paused';
  logs: ReminderLog[];
}

export interface CaregiverPermissions {
  medications: boolean;
  reminders: boolean;
  documents: boolean;
  safetyAlerts: boolean;
}

export interface CaregiverAccess {
  accessId: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  caregiverEmail: string;
  caregiverName: string;
  relationship: string;
  permissions: CaregiverPermissions;
  consentStatus: 'active' | 'revoked';
  grantedAt: string;
}
