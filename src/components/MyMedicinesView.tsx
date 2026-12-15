import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pill,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Medication } from '../types';
import { VoicePlayer } from './VoicePlayer';

export const MyMedicinesView: React.FC = () => {
  const {
    user,
    medications,
    latestSafetyCheck,
    saveConfirmedMedications,
    updateMedication,
    deleteMedication,
    language,
    setLanguage,
  } = useApp();

  const [filter, setFilter] = useState<'confirmed' | 'completed' | 'all'>('confirmed');
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [confirmCompleteMed, setConfirmCompleteMed] = useState<Medication | null>(null);

  const [draft, setDraft] = useState({
    medicineName: '',
    activeIngredient: '',
    strength: '',
    dosage: '',
    frequency: '',
    duration: '',
    prescribedInstructions: '',
    prescriberName: '',
    startDate: new Date().toISOString().slice(0, 10),
  });

  const filteredMeds = useMemo(() => {
    return medications.filter((m) => {
      if (filter !== 'all' && m.confirmationStatus !== filter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        m.medicineName.toLowerCase().includes(q) ||
        m.activeIngredient.toLowerCase().includes(q) ||
        (m.prescriberName || '').toLowerCase().includes(q)
      );
    });
  }, [medications, filter, search]);

  const handleAddVerified = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !draft.medicineName.trim()) return;
    const med: Medication = {
      medicationId: `med_${Date.now()}`,
      userId: user.userId,
      medicineName: draft.medicineName.trim(),
      activeIngredient: draft.activeIngredient.trim(),
      strength: draft.strength.trim(),
      dosage: draft.dosage.trim() || '1 dose',
      frequency: draft.frequency.trim() || 'As prescribed',
      duration: draft.duration.trim(),
      prescribedInstructions: draft.prescribedInstructions.trim(),
      generalPurpose: 'User-entered verified medicine record.',
      simpleExplanation: draft.prescribedInstructions.trim()
        ? `${draft.dosage} ${draft.frequency}. ${draft.prescribedInstructions}`.trim()
        : `${draft.dosage} ${draft.frequency}`.trim(),
      startDate: draft.startDate,
      endDate: '',
      confirmationStatus: 'confirmed',
      sourceDocumentId: 'manual',
      prescriberName: draft.prescriberName.trim() || undefined,
      language,
    };
    await saveConfirmedMedications([med]);
    setDraft({
      medicineName: '',
      activeIngredient: '',
      strength: '',
      dosage: '',
      frequency: '',
      duration: '',
      prescribedInstructions: '',
      prescriberName: '',
      startDate: new Date().toISOString().slice(0, 10),
    });
    setShowAddModal(false);
  };

  const handleConfirmCompletion = async () => {
    if (!confirmCompleteMed) return;
    await updateMedication(confirmCompleteMed.medicationId, {
      confirmationStatus: 'completed',
      endDate: new Date().toISOString().slice(0, 10),
    });
    setConfirmCompleteMed(null);
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#211746]">
              Unified Medication History
            </h1>
            <p className="mt-1 text-sm text-[#211746]/75">
              Track confirmed medicines across doctors, spot duplicate active ingredients, and
              explicitly mark completed courses.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#542B91] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#3f1e70]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Verified Medicine</span>
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-xl bg-[#E8D8FF]/45 p-1">
            {(['confirmed', 'completed', 'all'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  filter === tab
                    ? 'bg-white text-[#211746] shadow-xs'
                    : 'text-[#542B91] hover:text-[#211746]'
                }`}
              >
                {tab === 'confirmed' ? 'Active Confirmed' : tab}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#542B91]/60" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search medicine or doctor..."
              className="w-full rounded-xl border border-[#CBB5FF] bg-white py-2 pl-9 pr-3 text-xs text-[#211746] focus:outline-none focus:ring-2 focus:ring-[#542B91]"
            />
          </div>
        </div>
      </div>

      {latestSafetyCheck && latestSafetyCheck.duplicates.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-sm text-amber-950">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0" />
            <span>Duplicate Active Ingredients Detected</span>
          </div>
          {latestSafetyCheck.duplicates.map((d) => (
            <p key={d.ingredient} className="mt-1 text-xs">
              <strong>{d.ingredient}:</strong> shared across {d.medicines.join(' & ')}. Confirm
              with your doctor or pharmacist.
            </p>
          ))}
        </div>
      )}

      {filteredMeds.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <Pill className="mx-auto h-10 w-10 text-[#542B91]/60" />
          <h2 className="mt-3 font-display text-lg font-bold text-[#211746]">
            No medicines match this view
          </h2>
          <p className="mt-1 text-sm text-[#211746]/70">
            Verify a prescription in the Prescription Analyzer or add a confirmed medicine manually.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredMeds.map((med) => (
            <article key={med.medicationId} className="glass-panel rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h3 className="font-display text-lg font-bold text-[#211746]">
                      {med.medicineName}
                    </h3>
                    {med.strength && (
                      <span className="font-mono text-sm font-semibold text-[#542B91]">
                        {med.strength}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#211746]/70">
                    Active Ingredient: {med.activeIngredient || 'Not specified'} ·{' '}
                    {med.prescriberName ? `Prescribed by ${med.prescriberName}` : 'Self-verified entry'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      med.confirmationStatus === 'confirmed'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {med.confirmationStatus === 'confirmed'
                      ? 'Active · User Confirmed'
                      : 'Completed'}
                  </span>

                  {med.confirmationStatus === 'confirmed' && (
                    <button
                      type="button"
                      onClick={() => setConfirmCompleteMed(med)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#CBB5FF] bg-white px-2.5 py-1 text-xs font-semibold text-[#542B91] hover:bg-[#E8D8FF]/40"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Completed
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void deleteMedication(med.medicationId)}
                    aria-label={`Delete ${med.medicineName}`}
                    className="rounded-lg border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4 text-xs">
                <div className="rounded-xl bg-[#FAF7FF] p-3">
                  <span className="text-[#211746]/60">Dosage &amp; Frequency</span>
                  <p className="mt-0.5 font-semibold text-[#211746]">
                    {med.dosage} · {med.frequency}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF7FF] p-3">
                  <span className="text-[#211746]/60">Instructions</span>
                  <p className="mt-0.5 font-semibold text-[#211746]">
                    {med.prescribedInstructions || 'As prescribed'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF7FF] p-3">
                  <span className="text-[#211746]/60">Duration</span>
                  <p className="mt-0.5 font-semibold text-[#211746]">
                    {med.duration || 'Ongoing / verify'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF7FF] p-3">
                  <span className="text-[#211746]/60">Dates</span>
                  <p className="mt-0.5 font-mono font-semibold text-[#211746] tabular-nums">
                    {med.startDate} {med.endDate ? `→ ${med.endDate}` : ''}
                  </p>
                </div>
              </div>

              {med.simpleExplanation && (
                <p className="text-sm text-[#211746]/85">{med.simpleExplanation}</p>
              )}

              <VoicePlayer
                title={`Listen (${med.medicineName})`}
                text={`${med.medicineName} ${med.strength}. ${med.generalPurpose} ${med.simpleExplanation}`}
                language={language}
                onLanguageChange={setLanguage}
                compact
              />
            </article>
          ))}
        </div>
      )}

      {/* Add Verified Medicine Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#211746]/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel relative w-full max-w-lg rounded-3xl p-6">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-[#542B91]"
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="font-display text-xl font-bold text-[#211746]">
              Add Verified Medicine
            </h2>
            <p className="mt-1 text-xs text-[#211746]/70">
              Enter details directly from your prescription label or doctor’s note.
            </p>

            <form onSubmit={handleAddVerified} className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Medicine Name *</label>
                <input
                  required
                  value={draft.medicineName}
                  onChange={(e) => setDraft({ ...draft, medicineName: e.target.value })}
                  placeholder="e.g., Glycomet"
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Active Ingredient</label>
                <input
                  value={draft.activeIngredient}
                  onChange={(e) => setDraft({ ...draft, activeIngredient: e.target.value })}
                  placeholder="e.g., Metformin"
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Strength</label>
                <input
                  value={draft.strength}
                  onChange={(e) => setDraft({ ...draft, strength: e.target.value })}
                  placeholder="e.g., 500 mg"
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Dosage *</label>
                <input
                  required
                  value={draft.dosage}
                  onChange={(e) => setDraft({ ...draft, dosage: e.target.value })}
                  placeholder="e.g., 1 tablet"
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Frequency *</label>
                <input
                  required
                  value={draft.frequency}
                  onChange={(e) => setDraft({ ...draft, frequency: e.target.value })}
                  placeholder="e.g., Twice daily"
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Duration</label>
                <input
                  value={draft.duration}
                  onChange={(e) => setDraft({ ...draft, duration: e.target.value })}
                  placeholder="e.g., 30 days"
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Prescriber Name</label>
                <input
                  value={draft.prescriberName}
                  onChange={(e) => setDraft({ ...draft, prescriberName: e.target.value })}
                  placeholder="Dr. ..."
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Start Date</label>
                <input
                  type="date"
                  value={draft.startDate}
                  onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">
                  Prescribed Instructions
                </label>
                <input
                  value={draft.prescribedInstructions}
                  onChange={(e) =>
                    setDraft({ ...draft, prescribedInstructions: e.target.value })
                  }
                  placeholder="e.g., Take after meals"
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2 mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-[#CBB5FF] bg-white px-4 py-2 text-xs font-semibold text-[#542B91]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#542B91] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3f1e70]"
                >
                  Save Verified Medicine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Completion Modal */}
      {confirmCompleteMed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#211746]/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel w-full max-w-md rounded-3xl p-6">
            <h2 className="font-display text-lg font-bold text-[#211746]">
              Confirm Medication Completion
            </h2>
            <p className="mt-2 text-sm text-[#211746]/80">
              Are you sure you want to mark{' '}
              <strong>
                {confirmCompleteMed.medicineName} {confirmCompleteMed.strength}
              </strong>{' '}
              as completed? Completed medicines are moved out of active interaction checks.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmCompleteMed(null)}
                className="rounded-xl border border-[#CBB5FF] bg-white px-4 py-2 text-xs font-semibold text-[#542B91]"
              >
                Keep Active
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmCompletion()}
                className="rounded-xl bg-[#542B91] px-4 py-2 text-xs font-semibold text-white"
              >
                Confirm Completed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
