import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { InteractionCategory } from '../types';
import { VoicePlayer } from './VoicePlayer';

const CATEGORY_STYLE: Record<
  InteractionCategory,
  {
    label: string;
    border: string;
    bg: string;
    text: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  RED: {
    label: 'Serious Interaction Identified — Prompt Professional Review',
    border: 'border-red-300',
    bg: 'bg-red-50/90',
    text: 'text-red-950',
    icon: AlertOctagon,
  },
  AMBER: {
    label: 'Potential Interaction — Professional Review Recommended',
    border: 'border-amber-300',
    bg: 'bg-amber-50/90',
    text: 'text-amber-950',
    icon: AlertTriangle,
  },
  GREEN: {
    label: 'No Interaction Identified in Available Database',
    border: 'border-emerald-200',
    bg: 'bg-emerald-50/80',
    text: 'text-emerald-950',
    icon: CheckCircle2,
  },
  UNVERIFIED: {
    label: 'Interaction Status Could Not Be Verified',
    border: 'border-slate-300',
    bg: 'bg-slate-50/90',
    text: 'text-slate-900',
    icon: HelpCircle,
  },
};

export const MedicationSafetyView: React.FC = () => {
  const {
    medications,
    latestSafetyCheck,
    safetyLoading,
    runSafetyCheck,
    language,
    setLanguage,
    setActiveTab,
  } = useApp();

  const [filter, setFilter] = useState<'ALL' | InteractionCategory>('ALL');

  const confirmedMeds = useMemo(
    () => medications.filter((m) => m.confirmationStatus === 'confirmed'),
    [medications]
  );

  const filteredResults = useMemo(() => {
    if (!latestSafetyCheck) return [];
    if (filter === 'ALL') return latestSafetyCheck.results;
    return latestSafetyCheck.results.filter((r) => r.category === filter);
  }, [latestSafetyCheck, filter]);

  const summarySpeech = useMemo(() => {
    if (!latestSafetyCheck) return '';
    const reds = latestSafetyCheck.results.filter((r) => r.category === 'RED').length;
    const ambers = latestSafetyCheck.results.filter((r) => r.category === 'AMBER').length;
    const dups = latestSafetyCheck.duplicates.length;
    return `Medication safety summary for ${confirmedMeds.length} confirmed medicines. ${dups} duplicate active ingredients detected. ${reds} serious interaction alerts and ${ambers} moderate review items found. Always consult your doctor or pharmacist before making any medication changes.`;
  }, [latestSafetyCheck, confirmedMeds.length]);

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-2xl font-bold text-[#211746]">
              Medication Safety &amp; Drug Interaction Checker
            </h1>
            <p className="mt-1 text-sm text-[#211746]/75">
              Compares active ingredients across your confirmed medicines from all doctors against a
              validated drug-interaction monograph database.
            </p>
          </div>

          <button
            type="button"
            disabled={safetyLoading || confirmedMeds.length === 0}
            onClick={() => void runSafetyCheck()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#542B91] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#3f1e70] disabled:opacity-60"
          >
            {safetyLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>{safetyLoading ? 'Checking safety...' : 'Re-run Safety Check'}</span>
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-[#CBB5FF]/60 bg-[#FAF7FF] px-4 py-3 text-xs text-[#211746]/80">
          <strong>Safety Principle:</strong> MediSamjho never uses AI guesswork for drug
          interactions and never advises stopping or changing a medicine on your own. Always discuss
          alerts with your prescribing doctor or pharmacist.
        </div>
      </div>

      {safetyLoading && (
        <div className="glass-panel rounded-3xl p-8 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#542B91]" />
          <p className="mt-3 font-display text-base font-bold text-[#211746]">
            Checking available medication safety information...
          </p>
        </div>
      )}

      {!safetyLoading && confirmedMeds.length < 2 && (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#542B91]/60" />
          <h2 className="mt-3 font-display text-lg font-bold text-[#211746]">
            Add at least 2 confirmed medicines to check interactions
          </h2>
          <p className="mt-1 text-sm text-[#211746]/70">
            Upload a prescription or add verified medicines to check for duplicate active
            ingredients and known interactions.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('prescription-analyzer')}
              className="rounded-xl bg-[#542B91] px-4 py-2.5 text-xs font-semibold text-white"
            >
              Analyze Prescription
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('my-medicines')}
              className="rounded-xl border border-[#CBB5FF] bg-white px-4 py-2.5 text-xs font-semibold text-[#542B91]"
            >
              Go to My Medicines
            </button>
          </div>
        </div>
      )}

      {!safetyLoading && confirmedMeds.length >= 2 && latestSafetyCheck && (
        <div className="space-y-6">
          <VoicePlayer
            title="Listen to Safety Summary"
            text={summarySpeech}
            language={language}
            onLanguageChange={setLanguage}
            compact
          />

          {/* Duplicate Active Ingredients Section (distinct from Drug-Drug Interactions) */}
          <section className="glass-panel rounded-3xl p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#211746]">
                1. Duplicate Active Ingredient Check
              </h2>
              <span className="text-xs font-semibold text-[#542B91]">
                {latestSafetyCheck.duplicates.length} duplicate
                {latestSafetyCheck.duplicates.length === 1 ? '' : 's'} detected
              </span>
            </div>

            {latestSafetyCheck.duplicates.length === 0 ? (
              <p className="mt-3 rounded-xl bg-emerald-50/80 px-4 py-3 text-sm text-emerald-900">
                No duplicate active ingredients detected across your confirmed active medicines.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {latestSafetyCheck.duplicates.map((dup) => (
                  <div
                    key={dup.ingredient}
                    className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-amber-950"
                  >
                    <div className="flex items-center gap-2 font-display text-base font-bold">
                      <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0" />
                      <span>Duplicate Ingredient: {dup.ingredient}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold">
                      Present in: {dup.medicines.join(' + ')}
                    </p>
                    <p className="mt-1 text-sm">{dup.description}</p>
                    <p className="mt-2 text-xs font-semibold text-amber-900">
                      Recommended Next Step: {dup.recommendedNextStep}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Pairwise Drug-Drug Interaction Results */}
          <section className="glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#211746]">
                  2. Drug-Drug Interaction Pairs
                </h2>
                <p className="text-xs text-[#211746]/65">
                  Source: {latestSafetyCheck.dataSource}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#E8D8FF]/45 p-1">
                {(['ALL', 'RED', 'AMBER', 'GREEN', 'UNVERIFIED'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilter(cat)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      filter === cat
                        ? 'bg-white text-[#211746] shadow-xs'
                        : 'text-[#542B91] hover:text-[#211746]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredResults.map((item) => {
                const style = CATEGORY_STYLE[item.category];
                const Icon = style.icon;
                return (
                  <article
                    key={item.pairId}
                    className={`rounded-2xl border ${style.border} ${style.bg} ${style.text} p-5`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold">
                          {item.medicineA} + {item.medicineB}
                        </h3>
                        <p className="mt-0.5 text-xs opacity-75">
                          Active ingredients: {item.ingredientA} &amp; {item.ingredientB}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-2.5 py-1 text-xs font-bold">
                        <Icon className="h-3.5 w-3.5" />
                        <span>
                          {item.category} · {item.severityClassification}
                        </span>
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed">{item.description}</p>

                    <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                      <p>
                        <strong>Evidence Source:</strong> {item.source}
                      </p>
                      <p>
                        <strong>Recommended Next Step:</strong> {item.recommendedNextStep}
                      </p>
                    </div>
                  </article>
                );
              })}

              {filteredResults.length === 0 && (
                <p className="rounded-xl bg-[#FAF7FF] py-6 text-center text-sm text-[#211746]/70">
                  No medicine pairs match the selected filter.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
