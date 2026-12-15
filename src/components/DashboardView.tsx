import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  Check,
  Clock,
  FileSearch,
  FileText,
  FlaskConical,
  Pill,
  ShieldAlert,
  ShieldCheck,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const DashboardView: React.FC = () => {
  const {
    user,
    isDemoMode,
    setActiveTab,
    medications,
    reminders,
    medicalDocuments,
    latestSafetyCheck,
    logReminderAction,
  } = useApp();

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const confirmedMeds = medications.filter((m) => m.confirmationStatus === 'confirmed');
  const activeReminders = reminders.filter((r) => r.status === 'active');

  const safetyAlerts = useMemo(() => {
    if (!latestSafetyCheck) return [];
    return latestSafetyCheck.results.filter(
      (r) => r.category === 'RED' || r.category === 'AMBER'
    );
  }, [latestSafetyCheck]);

  // Weekly adherence summary computed from real logged doses
  const weeklyBars = useMemo(() => {
    const days: Array<{ label: string; iso: string; taken: number; skipped: number }> = [];
    const today = new Date();
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      let taken = 0;
      let skipped = 0;
      reminders.forEach((r) => {
        r.logs.forEach((l) => {
          if (l.date === iso) {
            if (l.status === 'taken') taken += 1;
            else skipped += 1;
          }
        });
      });
      days.push({ label, iso, taken, skipped });
    }
    return days;
  }, [reminders]);

  const maxBarTotal = Math.max(1, ...weeklyBars.map((d) => d.taken + d.skipped));

  const quickCards = [
    {
      id: 'prescription-analyzer' as const,
      title: 'Prescription Analyzer',
      desc: 'Upload and understand medical prescriptions in your language.',
      icon: FileSearch,
      bg: 'from-[#E8D8FF]/70 to-white',
    },
    {
      id: 'lab-analyzer' as const,
      title: 'Lab Report Analyzer',
      desc: 'Understand laboratory test results and reference ranges.',
      icon: FlaskConical,
      bg: 'from-[#D9E8FF]/75 to-white',
    },
    {
      id: 'medication-safety' as const,
      title: 'Medication Safety Checker',
      desc: 'Check confirmed medicines for interactions and duplicates.',
      icon: ShieldCheck,
      bg: 'from-[#F8DDF2]/75 to-white',
    },
    {
      id: 'my-medicines' as const,
      title: 'My Medicines',
      desc: `Review your ${confirmedMeds.length} confirmed active medications.`,
      icon: Pill,
      bg: 'from-[#E8D8FF]/55 to-white',
    },
    {
      id: 'reminders' as const,
      title: 'Reminders',
      desc: `Manage ${activeReminders.length} confirmed daily reminder schedules.`,
      icon: Clock,
      bg: 'from-[#D9E8FF]/60 to-white',
    },
    {
      id: 'caregiver' as const,
      title: 'Caregiver Access',
      desc: 'Share approved medications and alerts with family caregivers.',
      icon: Users,
      bg: 'from-[#F8DDF2]/60 to-white',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="glass-panel flex flex-col justify-between gap-5 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-7">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#542B91]">
            {isDemoMode
              ? 'Demo Mode · Synthetic Sample Data'
              : 'Personal Health Workspace'}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-[#211746] sm:text-3xl">
            {greeting}, {user?.name || 'Patient'}
          </h1>
          <p className="mt-1.5 text-sm text-[#211746]/75">
            Your health information, made easier to understand.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('prescription-analyzer')}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#542B91] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3f1e70] whitespace-nowrap shrink-0"
        >
          <Upload className="h-4 w-4" />
          <span>Quick Upload Prescription</span>
        </button>
      </section>

      {/* 6 Core Dashboard Action Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {quickCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveTab(card.id)}
              className={`group flex flex-col justify-between rounded-2xl border border-[#CBB5FF]/50 bg-gradient-to-br ${card.bg} p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md`}
            >
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#542B91] shadow-xs border border-[#CBB5FF]/40">
                  <Icon className="h-5 w-5" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#542B91]/60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#542B91]" />
              </div>
              <div className="mt-4">
                <h2 className="font-display text-base font-bold text-[#211746]">
                  {card.title}
                </h2>
                <p className="mt-1 text-sm text-[#211746]/70">{card.desc}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Upcoming Reminders & Recent Safety Alerts */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Reminders */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#211746]">
              Upcoming Reminders
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('reminders')}
              className="text-xs font-semibold text-[#542B91] hover:underline"
            >
              Manage all
            </button>
          </div>

          {activeReminders.length === 0 ? (
            <div className="mt-6 rounded-xl bg-[#FAF7FF] p-5 text-center">
              <p className="text-sm text-[#211746]/70">No reminders scheduled yet.</p>
              <button
                type="button"
                onClick={() => setActiveTab('reminders')}
                className="mt-3 rounded-lg bg-[#542B91] px-4 py-2 text-xs font-semibold text-white"
              >
                Add Reminder
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {activeReminders.slice(0, 4).map((rem) => (
                <div
                  key={rem.reminderId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CBB5FF]/40 bg-white/85 px-4 py-3"
                >
                  <div>
                    <p className="font-display text-sm font-bold text-[#211746]">
                      {rem.medicineName}
                    </p>
                    <p className="text-xs text-[#211746]/70">
                      <span className="font-mono font-semibold text-[#542B91] tabular-nums">
                        {rem.reminderTime}
                      </span>{' '}
                      · {rem.dosage || '1 dose'} · {rem.prescribedFrequency}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void logReminderAction(rem.reminderId, 'taken')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Taken
                    </button>
                    <button
                      type="button"
                      onClick={() => void logReminderAction(rem.reminderId, 'skipped')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Skip
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Safety Alerts */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#211746]">
              Medication Safety Overview
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('medication-safety')}
              className="text-xs font-semibold text-[#542B91] hover:underline"
            >
              Open safety checker
            </button>
          </div>

          {confirmedMeds.length < 2 ? (
            <div className="mt-6 rounded-xl bg-[#FAF7FF] p-5 text-center">
              <p className="text-sm text-[#211746]/70">
                Add at least 2 confirmed medicines to check for potential interactions or duplicate
                ingredients.
              </p>
            </div>
          ) : safetyAlerts.length === 0 &&
            (latestSafetyCheck?.duplicates.length || 0) === 0 ? (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-900">
              <p className="font-semibold">
                No listed interactions identified across checked pairs
              </p>
              <p className="mt-1 text-xs text-emerald-800">
                Note: This does not guarantee safety. Always confirm full combinations with your
                doctor or pharmacist.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {latestSafetyCheck?.duplicates.map((dup) => (
                <div
                  key={dup.ingredient}
                  className="rounded-xl border border-amber-300 bg-amber-50/90 p-3.5 text-xs text-amber-950"
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0" />
                    <span>Duplicate Active Ingredient: {dup.ingredient}</span>
                  </div>
                  <p className="mt-1 text-amber-900">
                    Found in: {dup.medicines.join(' & ')}
                  </p>
                </div>
              ))}
              {safetyAlerts.slice(0, 3).map((alert) => (
                <div
                  key={alert.pairId}
                  className={`rounded-xl border p-3.5 text-xs ${
                    alert.category === 'RED'
                      ? 'border-red-300 bg-red-50/90 text-red-950'
                      : 'border-amber-300 bg-amber-50/90 text-amber-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span>
                      {alert.medicineA} + {alert.medicineB}
                    </span>
                    <span className="font-mono uppercase">{alert.category}</span>
                  </div>
                  <p className="mt-1 opacity-90">{alert.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Bottom Row: Weekly Adherence + Recent Documents & Medication Overview */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#211746]">
              Weekly Medication Summary
            </h2>
            <span className="text-xs text-[#211746]/60">Last 7 days</span>
          </div>
          <p className="mt-1 text-xs text-[#211746]/65">
            Logged doses marked as Taken vs Skipped from your reminder schedule.
          </p>

          <div className="mt-5 grid grid-cols-7 gap-2 items-end h-36 pt-2">
            {weeklyBars.map((day) => {
              const takenHeight = Math.round((day.taken / maxBarTotal) * 100);
              const skippedHeight = Math.round((day.skipped / maxBarTotal) * 100);
              return (
                <div key={day.iso} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="flex w-full max-w-[28px] flex-col justify-end h-24 rounded-lg bg-[#FAF7FF] overflow-hidden border border-[#CBB5FF]/30">
                    {day.skipped > 0 && (
                      <div
                        style={{ height: `${skippedHeight}%` }}
                        className="w-full bg-amber-400"
                        title={`${day.skipped} skipped`}
                      />
                    )}
                    {day.taken > 0 && (
                      <div
                        style={{ height: `${takenHeight}%` }}
                        className="w-full bg-[#542B91]"
                        title={`${day.taken} taken`}
                      />
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-[#211746]/70">{day.label}</span>
                  <span className="font-mono text-[10px] text-[#542B91] tabular-nums">
                    {day.taken}/{day.taken + day.skipped}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#211746]">
              Recent Documents &amp; Active Medicines
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className="text-xs font-semibold text-[#542B91] hover:underline"
            >
              View document history
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold text-[#542B91]">Recent Uploads</p>
              {medicalDocuments.length === 0 ? (
                <p className="rounded-xl bg-[#FAF7FF] p-4 text-xs text-[#211746]/65">
                  No uploaded documents yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {medicalDocuments.slice(0, 3).map((doc) => (
                    <div
                      key={doc.documentId}
                      className="flex items-start gap-2.5 rounded-xl border border-[#CBB5FF]/40 bg-white/85 p-3"
                    >
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#542B91]" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#211746]">
                          {doc.fileName}
                        </p>
                        <p className="text-[11px] text-[#211746]/65">
                          {doc.documentType === 'lab_report' ? 'Lab Report' : 'Prescription'} ·{' '}
                          {new Date(doc.uploadDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[#542B91]">Confirmed Medicines</p>
              {confirmedMeds.length === 0 ? (
                <p className="rounded-xl bg-[#FAF7FF] p-4 text-xs text-[#211746]/65">
                  No confirmed medicines yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {confirmedMeds.slice(0, 3).map((med) => (
                    <div
                      key={med.medicationId}
                      className="rounded-xl border border-[#CBB5FF]/40 bg-white/85 p-3"
                    >
                      <p className="text-xs font-semibold text-[#211746]">
                        {med.medicineName}{' '}
                        <span className="font-mono text-[#542B91]">{med.strength}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#211746]/65">
                        {med.dosage} · {med.frequency}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
