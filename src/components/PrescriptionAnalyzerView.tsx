import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Languages,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type {
  ExtractedMedicineDraft,
  LanguageCode,
  Medication,
  MedicineExplanation,
  PrescriptionExtractionResult,
} from '../types';
import { VoicePlayer } from './VoicePlayer';

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];

export const PrescriptionAnalyzerView: React.FC = () => {
  const { user, language, setLanguage, saveDocument, saveConfirmedMedications, setActiveTab } =
    useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    mimeType: string;
    dataUrl: string;
    sizeBytes: number;
  } | null>(null);

  const [step, setStep] = useState<'upload' | 'verify' | 'results'>('upload');
  const [processingState, setProcessingState] = useState<
    null | 'reading' | 'explaining'
  >(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [extraction, setExtraction] = useState<PrescriptionExtractionResult | null>(null);
  const [explanations, setExplanations] = useState<MedicineExplanation[]>([]);
  const [savedToHistory, setSavedToHistory] = useState(false);

  const handleFile = (file: File) => {
    setError(null);
    setSuccessMsg(null);
    if (!ACCEPTED_TYPES.includes(file.type.toLowerCase())) {
      setError('Unsupported file format. Please upload a JPG, JPEG, PNG, or PDF prescription.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds 10 MB. Please upload a smaller image or PDF.');
      return;
    }

    const reader = new FileReader();
    reader.onprogress = (ev) => {
      if (ev.lengthComputable) {
        setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };
    reader.onload = () => {
      setUploadProgress(100);
      setSelectedFile({
        name: file.name,
        mimeType: file.type === 'image/jpg' ? 'image/jpeg' : file.type,
        dataUrl: String(reader.result || ''),
        sizeBytes: file.size,
      });
      setExtraction(null);
      setExplanations([]);
      setStep('upload');
      setSavedToHistory(false);
    };
    reader.onerror = () => {
      setError('Could not read the selected file. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleExtractPrescription = async () => {
    if (!selectedFile) return;
    setError(null);
    setProcessingState('reading');
    try {
      const res = await fetch('/api/ai/analyze-prescription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileData: selectedFile.dataUrl,
          mimeType: selectedFile.mimeType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not read prescription.');
      }
      setExtraction(data.extraction as PrescriptionExtractionResult);
      setStep('verify');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to analyze prescription right now. Please try again.'
      );
    } finally {
      setProcessingState(null);
    }
  };

  const updateDraftField = (
    id: string,
    field: keyof ExtractedMedicineDraft,
    value: string | boolean
  ) => {
    if (!extraction) return;
    setExtraction({
      ...extraction,
      medicines: extraction.medicines.map((m) =>
        m.id === id ? { ...m, [field]: value } : m
      ),
    });
  };

  const generateExplanations = async (targetLanguage: LanguageCode) => {
    if (!extraction) return;
    const confirmedDrafts = extraction.medicines.filter((m) => m.userConfirmed);
    if (confirmedDrafts.length === 0) {
      setError(
        'Please review and check the confirmation box on at least one medicine before generating explanations.'
      );
      return;
    }

    setError(null);
    setProcessingState('explaining');
    try {
      const res = await fetch('/api/ai/explain-prescription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medicines: confirmedDrafts,
          language: targetLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not prepare explanation.');
      }
      setExplanations(data.explanations || []);
      setStep('results');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to prepare explanation. Please retry.'
      );
    } finally {
      setProcessingState(null);
    }
  };

  const handleLanguageSwitchInResults = async (nextLang: LanguageCode) => {
    setLanguage(nextLang);
    if (step === 'results' && extraction) {
      await generateExplanations(nextLang);
    }
  };

  const handleSaveVerifiedToMyMedicines = async () => {
    if (!extraction || !user) return;
    const confirmedDrafts = extraction.medicines.filter((m) => m.userConfirmed);
    if (confirmedDrafts.length === 0) return;

    const docId = `doc_${Date.now()}`;
    const today = new Date().toISOString().slice(0, 10);

    const newMeds: Medication[] = confirmedDrafts.map((draft, idx) => {
      const exp = explanations.find((e) => e.medicineId === draft.id);
      return {
        medicationId: `med_${Date.now()}_${idx}`,
        userId: user.userId,
        medicineName: draft.medicineName,
        activeIngredient: draft.activeIngredient,
        strength: draft.strength,
        dosage: draft.dosage,
        frequency: draft.frequency,
        duration: draft.duration,
        prescribedInstructions: draft.instructions,
        generalPurpose: exp?.generalPurpose || '',
        simpleExplanation: exp?.simpleExplanation || '',
        startDate: extraction.prescriptionDate || today,
        endDate: '',
        confirmationStatus: 'confirmed',
        sourceDocumentId: docId,
        prescriberName: extraction.prescriberName || undefined,
        language,
      };
    });

    await saveDocument({
      documentId: docId,
      userId: user.userId,
      fileName: selectedFile?.name || 'Uploaded_Prescription',
      documentType: 'prescription',
      mimeType: selectedFile?.mimeType || 'image/jpeg',
      uploadDate: new Date().toISOString(),
      processingStatus: 'verified',
      summary: `${newMeds.length} verified medicine${newMeds.length > 1 ? 's' : ''} saved`,
      prescriberInfo: extraction.prescriberName || undefined,
      associatedRecordIds: newMeds.map((m) => m.medicationId),
      previewDataUrl:
        selectedFile?.mimeType.startsWith('image/') ? selectedFile.dataUrl : undefined,
    });

    await saveConfirmedMedications(newMeds);
    setSavedToHistory(true);
    setSuccessMsg(
      'Verified medicines have been saved to My Medicines and checked in Medication Safety.'
    );
  };

  const resetAll = () => {
    setSelectedFile(null);
    setExtraction(null);
    setExplanations([]);
    setStep('upload');
    setError(null);
    setSuccessMsg(null);
    setSavedToHistory(false);
    setUploadProgress(0);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#211746]">
              AI Prescription Analyzer
            </h1>
            <p className="mt-1 text-sm text-[#211746]/75">
              Upload a prescription image or PDF, verify every extracted medicine line, and listen
              in your preferred language.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
            <span
              className={`rounded-lg px-3 py-1.5 ${
                step === 'upload'
                  ? 'bg-[#542B91] text-white'
                  : 'bg-[#E8D8FF]/60 text-[#542B91]'
              }`}
            >
              1. Upload
            </span>
            <span
              className={`rounded-lg px-3 py-1.5 ${
                step === 'verify'
                  ? 'bg-[#542B91] text-white'
                  : 'bg-[#E8D8FF]/60 text-[#542B91]'
              }`}
            >
              2. Verify OCR
            </span>
            <span
              className={`rounded-lg px-3 py-1.5 ${
                step === 'results'
                  ? 'bg-[#542B91] text-white'
                  : 'bg-[#E8D8FF]/60 text-[#542B91]'
              }`}
            >
              3. Plain Explanation
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('medication-safety')}
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            View Safety Check
          </button>
        </div>
      )}

      {/* Loading Skeleton / Progress */}
      {processingState && (
        <div className="glass-panel rounded-3xl p-8 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#542B91]" />
          <p className="mt-3 font-display text-lg font-bold text-[#211746]">
            {processingState === 'reading'
              ? 'Reading your prescription...'
              : 'Preparing your explanation...'}
          </p>
          <p className="mt-1 text-sm text-[#211746]/70">
            {processingState === 'reading'
              ? 'Extracting medicine names, strengths, and dosage instructions without guessing unclear handwriting.'
              : 'Translating instructions into simple, everyday language.'}
          </p>
          <div className="mx-auto mt-6 max-w-md space-y-2.5">
            <div className="h-3 animate-pulse rounded-full bg-[#E8D8FF]" />
            <div className="h-3 w-4/5 animate-pulse rounded-full bg-[#E8D8FF]/70 mx-auto" />
          </div>
        </div>
      )}

      {/* Step 1: Upload Zone */}
      {!processingState && step === 'upload' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-panel rounded-3xl p-6 lg:col-span-7">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`flex min-h-[260px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                dragActive
                  ? 'border-[#542B91] bg-[#E8D8FF]/45'
                  : 'border-[#CBB5FF] bg-[#FAF7FF]/80'
              }`}
            >
              <UploadCloud className="h-10 w-10 text-[#542B91]" />
              <h2 className="mt-3 font-display text-lg font-bold text-[#211746]">
                Drop your prescription here
              </h2>
              <p className="mt-1 text-sm text-[#211746]/70">
                Supports JPG, JPEG, PNG images and PDF files (up to 10 MB).
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
                className="sr-only"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-5 rounded-xl bg-[#542B91] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3f1e70]"
              >
                Select File
              </button>
            </div>

            {selectedFile && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CBB5FF]/60 bg-white/90 p-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#211746]">
                    {selectedFile.name}
                  </p>
                  <p className="font-mono text-xs text-[#211746]/65 tabular-nums">
                    {(selectedFile.sizeBytes / 1024).toFixed(1)} KB · Upload ready ({uploadProgress}%)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={resetAll}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#CBB5FF] bg-white px-3 py-1.5 text-xs font-semibold text-[#542B91] hover:bg-[#E8D8FF]/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExtractPrescription()}
                    className="rounded-lg bg-[#542B91] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#3f1e70]"
                  >
                    Analyze Prescription
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Preview Panel */}
          <div className="glass-panel rounded-3xl p-6 lg:col-span-5">
            <h3 className="font-display text-base font-bold text-[#211746]">
              Document Preview
            </h3>
            {!selectedFile ? (
              <div className="mt-4 flex h-60 flex-col items-center justify-center rounded-2xl bg-[#FAF7FF] text-center p-4">
                <FileText className="h-8 w-8 text-[#542B91]/50" />
                <p className="mt-2 text-xs text-[#211746]/65">
                  Your uploaded prescription image or PDF preview will appear here.
                </p>
              </div>
            ) : selectedFile.mimeType === 'application/pdf' ? (
              <div className="mt-4">
                <iframe
                  title="Uploaded prescription PDF preview"
                  src={selectedFile.dataUrl}
                  className="h-72 w-full rounded-2xl border border-[#CBB5FF]/50 bg-white"
                />
              </div>
            ) : (
              <div className="mt-4 overflow-hidden rounded-2xl border border-[#CBB5FF]/50 bg-white">
                <img
                  src={selectedFile.dataUrl}
                  alt="Uploaded prescription preview"
                  className="max-h-72 w-full object-contain"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 2: Editable Verification Screen */}
      {!processingState && step === 'verify' && extraction && (
        <div className="space-y-5">
          <div className="glass-panel rounded-3xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#211746]">
                  Verify Extracted Prescription Details
                </h2>
                <p className="mt-1 text-sm text-[#211746]/75">
                  Please check each medicine against your paper prescription. Uncertain or
                  handwritten items are never saved automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('upload')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBB5FF] bg-white px-3.5 py-2 text-xs font-semibold text-[#542B91]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Replace File
              </button>
            </div>

            {extraction.unclearNotes && (
              <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950">
                <p className="font-semibold">OCR Extraction Note</p>
                <p className="mt-0.5 text-xs">{extraction.unclearNotes}</p>
              </div>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#211746]">
                  Prescriber Name
                </label>
                <input
                  type="text"
                  value={extraction.prescriberName}
                  onChange={(e) =>
                    setExtraction({ ...extraction, prescriberName: e.target.value })
                  }
                  placeholder="Not listed"
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#211746]">
                  Clinic / Hospital
                </label>
                <input
                  type="text"
                  value={extraction.clinicName}
                  onChange={(e) =>
                    setExtraction({ ...extraction, clinicName: e.target.value })
                  }
                  placeholder="Not listed"
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#211746]">
                  Prescription Date
                </label>
                <input
                  type="text"
                  value={extraction.prescriptionDate}
                  onChange={(e) =>
                    setExtraction({ ...extraction, prescriptionDate: e.target.value })
                  }
                  placeholder="YYYY-MM-DD"
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>
          </div>

          {extraction.medicines.length === 0 ? (
            <div className="glass-panel rounded-2xl p-6 text-center">
              <p className="text-sm font-semibold text-[#211746]">
                Unable to confidently identify medicines from this image.
              </p>
              <p className="mt-1 text-xs text-[#211746]/70">
                Please upload a clearer photo or verify directly with your doctor or pharmacist.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {extraction.medicines.map((med, idx) => (
                <div key={med.id} className="glass-panel rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CBB5FF]/35 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#542B91]">
                        Medicine {idx + 1}
                      </span>
                      <span className="text-xs text-[#211746]/65">·</span>
                      <span
                        className={`text-xs font-semibold ${
                          med.needsVerification ? 'text-amber-800' : 'text-emerald-700'
                        }`}
                      >
                        {med.needsVerification
                          ? 'Needs Verification (Unclear or Partial OCR)'
                          : 'High Extraction Confidence'}
                      </span>
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#CBB5FF] bg-[#FAF7FF] px-3 py-1.5 text-xs font-semibold text-[#211746]">
                      <input
                        type="checkbox"
                        checked={med.userConfirmed}
                        onChange={(e) =>
                          updateDraftField(med.id, 'userConfirmed', e.target.checked)
                        }
                        className="h-4 w-4 accent-[#542B91]"
                      />
                      <span>I confirm this matches my prescription</span>
                    </label>
                  </div>

                  {med.needsVerification && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <span>
                        {med.unclearReason ||
                          'Unable to confidently identify this information. Please verify with your doctor or pharmacist.'}
                      </span>
                    </div>
                  )}

                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#211746]/80">
                        Medicine Name
                      </label>
                      <input
                        type="text"
                        value={med.medicineName}
                        onChange={(e) =>
                          updateDraftField(med.id, 'medicineName', e.target.value)
                        }
                        className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#211746]/80">
                        Active Ingredient
                      </label>
                      <input
                        type="text"
                        value={med.activeIngredient}
                        onChange={(e) =>
                          updateDraftField(med.id, 'activeIngredient', e.target.value)
                        }
                        placeholder="If identifiable"
                        className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#211746]/80">
                        Strength
                      </label>
                      <input
                        type="text"
                        value={med.strength}
                        onChange={(e) => updateDraftField(med.id, 'strength', e.target.value)}
                        placeholder="e.g., 500 mg"
                        className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#211746]/80">
                        Dosage
                      </label>
                      <input
                        type="text"
                        value={med.dosage}
                        onChange={(e) => updateDraftField(med.id, 'dosage', e.target.value)}
                        placeholder="e.g., 1 tablet"
                        className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#211746]/80">
                        Frequency
                      </label>
                      <input
                        type="text"
                        value={med.frequency}
                        onChange={(e) => updateDraftField(med.id, 'frequency', e.target.value)}
                        placeholder="e.g., Twice daily"
                        className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#211746]/80">
                        Duration
                      </label>
                      <input
                        type="text"
                        value={med.duration}
                        onChange={(e) => updateDraftField(med.id, 'duration', e.target.value)}
                        placeholder="e.g., 14 days"
                        className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#211746]/80">
                        Instructions
                      </label>
                      <input
                        type="text"
                        value={med.instructions}
                        onChange={(e) =>
                          updateDraftField(med.id, 'instructions', e.target.value)
                        }
                        placeholder="e.g., After meals"
                        className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl glass-panel p-5">
            <div className="flex items-center gap-3">
              <Languages className="h-5 w-5 text-[#542B91]" />
              <div>
                <p className="text-xs font-semibold text-[#211746]">Explanation Language</p>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="mt-1 rounded-lg border border-[#CBB5FF] bg-white px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="en">English</option>
                  <option value="ta">Tamil (தமிழ்)</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void generateExplanations(language)}
              className="rounded-xl bg-[#542B91] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3f1e70]"
            >
              Generate Simple Explanation
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Prescription Results Page */}
      {!processingState && step === 'results' && extraction && (
        <div className="space-y-6">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
            <div>
              <h2 className="font-display text-xl font-bold text-[#211746]">
                Your Verified Prescription Explained
              </h2>
              <p className="mt-1 text-sm text-[#211746]/75">
                {extraction.prescriberName
                  ? `Prescribed by ${extraction.prescriberName}`
                  : 'Verified medication guide'}{' '}
                {extraction.prescriptionDate ? `· ${extraction.prescriptionDate}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Explanation language"
                value={language}
                onChange={(e) => void handleLanguageSwitchInResults(e.target.value as LanguageCode)}
                className="rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-xs font-semibold text-[#211746]"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>

              {!savedToHistory && (
                <button
                  type="button"
                  onClick={() => void handleSaveVerifiedToMyMedicines()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#542B91] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3f1e70]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Save to My Medicines &amp; Run Safety Check
                </button>
              )}

              <button
                type="button"
                onClick={resetAll}
                className="rounded-xl border border-[#CBB5FF] bg-white px-3.5 py-2 text-xs font-semibold text-[#542B91]"
              >
                Analyze Another
              </button>
            </div>
          </div>

          <div className="grid gap-5">
            {extraction.medicines
              .filter((m) => m.userConfirmed)
              .map((med) => {
                const exp = explanations.find((e) => e.medicineId === med.id);
                const speechText = exp
                  ? `${med.medicineName} ${med.strength}. ${exp.generalPurpose}. ${exp.simpleExplanation}. ${exp.instructionMeaning}. ${exp.importantWarnings}`
                  : `${med.medicineName} ${med.strength}. ${med.dosage} ${med.frequency}. ${med.instructions}`;

                return (
                  <article key={med.id} className="glass-panel rounded-3xl p-6 space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#CBB5FF]/40 pb-3">
                      <div>
                        <h3 className="font-display text-xl font-bold text-[#211746]">
                          {med.medicineName}{' '}
                          {med.strength && (
                            <span className="font-mono text-base font-semibold text-[#542B91]">
                              {med.strength}
                            </span>
                          )}
                        </h3>
                        {med.activeIngredient && (
                          <p className="text-xs text-[#211746]/65">
                            Active ingredient: {med.activeIngredient}
                          </p>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-emerald-700">
                        User-Verified Details
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-4 text-sm">
                      <div className="rounded-xl bg-[#FAF7FF] p-3">
                        <p className="text-xs text-[#211746]/60">Prescribed Dosage</p>
                        <p className="mt-0.5 font-semibold text-[#211746]">
                          {med.dosage || 'Verify with pharmacist'}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#FAF7FF] p-3">
                        <p className="text-xs text-[#211746]/60">Frequency</p>
                        <p className="mt-0.5 font-semibold text-[#211746]">
                          {med.frequency || 'Verify with pharmacist'}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#FAF7FF] p-3">
                        <p className="text-xs text-[#211746]/60">Duration</p>
                        <p className="mt-0.5 font-semibold text-[#211746]">
                          {med.duration || 'Not specified'}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#FAF7FF] p-3">
                        <p className="text-xs text-[#211746]/60">Instructions</p>
                        <p className="mt-0.5 font-semibold text-[#211746]">
                          {med.instructions || 'Ask your pharmacist'}
                        </p>
                      </div>
                    </div>

                    {exp && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-2xl border border-[#CBB5FF]/40 bg-white/85 p-4">
                          <p className="text-xs font-semibold text-[#542B91]">
                            General Purpose
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-[#211746]">
                            {exp.generalPurpose}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#CBB5FF]/40 bg-white/85 p-4">
                          <p className="text-xs font-semibold text-[#542B91]">
                            Simple-Language Explanation
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-[#211746]">
                            {exp.simpleExplanation}
                          </p>
                          <p className="mt-2 text-xs text-[#211746]/75">
                            {exp.instructionMeaning}
                          </p>
                        </div>
                      </div>
                    )}

                    {exp?.importantWarnings && (
                      <p className="text-xs text-[#211746]/80">
                        <span className="font-semibold text-[#542B91]">Safety Note: </span>
                        {exp.importantWarnings}
                      </p>
                    )}

                    <VoicePlayer
                      title={`Listen to Explanation (${med.medicineName})`}
                      text={speechText}
                      language={language}
                      onLanguageChange={(l) => void handleLanguageSwitchInResults(l)}
                    />
                  </article>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
};
