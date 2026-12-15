import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  Clock,
  Edit2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Reminder } from '../types';

export const RemindersView: React.FC = () => {
  const {
    user,
    medications,
    reminders,
    saveReminder,
    deleteReminder,
    logReminderAction,
    requestNotificationPermission,
  } = useApp();

  const [editing, setEditing] = useState<Reminder | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const [form, setForm] = useState({
    medicationId: '',
    medicineName: '',
    dosage: '',
    prescribedFrequency: '',
    duration: '',
    reminderTime: '08:00',
    userConfirmedSchedule: false,
  });

  const confirmedMeds = medications.filter((m) => m.confirmationStatus === 'confirmed');

  const openNew = () => {
    setEditing(null);
    const first = confirmedMeds[0];
    setForm({
      medicationId: first?.medicationId || '',
      medicineName: first ? `${first.medicineName} ${first.strength}`.trim() : '',
      dosage: first?.dosage || '',
      prescribedFrequency: first?.frequency || '',
      duration: first?.duration || '',
      reminderTime: '08:00',
      userConfirmedSchedule: false,
    });
    setShowForm(true);
  };

  const openEdit = (rem: Reminder) => {
    setEditing(rem);
    setForm({
      medicationId: rem.medicationId,
      medicineName: rem.medicineName,
      dosage: rem.dosage,
      prescribedFrequency: rem.prescribedFrequency,
      duration: rem.duration,
      reminderTime: rem.reminderTime,
      userConfirmedSchedule: rem.userConfirmedSchedule,
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.userConfirmedSchedule) return;

    const payload: Reminder = {
      reminderId: editing?.reminderId || `rem_${Date.now()}`,
      userId: user.userId,
      medicationId: form.medicationId,
      medicineName: form.medicineName.trim(),
      dosage: form.dosage.trim(),
      prescribedFrequency: form.prescribedFrequency.trim(),
      duration: form.duration.trim(),
      reminderTime: form.reminderTime,
      userConfirmedSchedule: form.userConfirmedSchedule,
      status: editing?.status || 'active',
      logs: editing?.logs || [],
    };
    await saveReminder(payload);
    setShowForm(false);
    setEditing(null);
  };

  const handleEnableBrowserNotifs = async () => {
    const result = await requestNotificationPermission();
    if (result === 'granted') {
      setNotifFeedback('Browser notifications enabled while this window remains open.');
    } else if (result === 'denied') {
      setNotifFeedback('Notification permission was denied in your browser settings.');
    } else if (result === 'unsupported') {
      setNotifFeedback('This browser does not support desktop web notifications.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#211746]">
              Smart Medication Reminders
            </h1>
            <p className="mt-1 text-sm text-[#211746]/75">
              Set and confirm exact reminder times for your verified medicines. MediSamjho never
              guesses reminder times from ambiguous text.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleEnableBrowserNotifs()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBB5FF] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#542B91] hover:bg-[#E8D8FF]/40"
            >
              <Bell className="h-4 w-4" />
              <span>Enable Browser Alerts</span>
            </button>
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#542B91] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#3f1e70]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Reminder</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#CBB5FF]/60 bg-[#FAF7FF] px-4 py-3 text-xs text-[#211746]/80">
          <BellOff className="mt-0.5 h-4 w-4 shrink-0 text-[#542B91]" />
          <span>
            Browser notifications can alert you while MediSamjho is open in your browser. They do
            not fire when the browser is closed—always keep an alarm or family check-in for
            critical doses.
          </span>
        </div>

        {notifFeedback && (
          <p className="mt-3 text-xs font-semibold text-[#542B91]">{notifFeedback}</p>
        )}
      </div>

      {reminders.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <Clock className="mx-auto h-10 w-10 text-[#542B91]/60" />
          <h2 className="mt-3 font-display text-lg font-bold text-[#211746]">
            No reminders scheduled
          </h2>
          <p className="mt-1 text-sm text-[#211746]/70">
            Add a confirmed reminder time to track your daily doses and weekly history.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {reminders.map((rem) => {
            const recentLogs = rem.logs.slice(0, 7);
            return (
              <article key={rem.reminderId} className="glass-panel rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xl font-bold text-[#542B91] tabular-nums">
                        {rem.reminderTime}
                      </span>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                          rem.status === 'active'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {rem.status === 'active' ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-bold text-[#211746]">
                      {rem.medicineName}
                    </h2>
                    <p className="text-xs text-[#211746]/70">
                      {rem.dosage} · {rem.prescribedFrequency}
                      {rem.duration ? ` · ${rem.duration}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(rem)}
                      aria-label={`Edit reminder for ${rem.medicineName}`}
                      className="rounded-lg border border-[#CBB5FF] bg-white p-1.5 text-[#542B91] hover:bg-[#E8D8FF]/40"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteReminder(rem.reminderId)}
                      aria-label={`Delete reminder for ${rem.medicineName}`}
                      className="rounded-lg border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void logReminderAction(rem.reminderId, 'taken')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Mark Taken Today
                  </button>
                  <button
                    type="button"
                    onClick={() => void logReminderAction(rem.reminderId, 'skipped')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    Mark Skipped
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void saveReminder({
                        ...rem,
                        status: rem.status === 'active' ? 'paused' : 'active',
                      })
                    }
                    className="ml-auto text-xs font-semibold text-[#542B91] hover:underline"
                  >
                    {rem.status === 'active' ? 'Pause' : 'Resume'}
                  </button>
                </div>

                {recentLogs.length > 0 && (
                  <div className="border-t border-[#CBB5FF]/35 pt-3">
                    <p className="mb-2 text-xs font-semibold text-[#211746]/70">
                      Recent Adherence History
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {recentLogs.map((log) => (
                        <span
                          key={log.logId}
                          className={`rounded-lg border px-2 py-1 font-mono text-[11px] tabular-nums ${
                            log.status === 'taken'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {log.date.slice(5)} · {log.status}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#211746]/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel relative w-full max-w-md rounded-3xl p-6">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Close reminder form"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-[#542B91]"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="font-display text-xl font-bold text-[#211746]">
              {editing ? 'Edit Medication Reminder' : 'Confirm New Reminder'}
            </h2>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              {confirmedMeds.length > 0 && !editing && (
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Select Confirmed Medicine (Optional)
                  </label>
                  <select
                    value={form.medicationId}
                    onChange={(e) => {
                      const chosen = confirmedMeds.find(
                        (m) => m.medicationId === e.target.value
                      );
                      if (chosen) {
                        setForm({
                          ...form,
                          medicationId: chosen.medicationId,
                          medicineName: `${chosen.medicineName} ${chosen.strength}`.trim(),
                          dosage: chosen.dosage,
                          prescribedFrequency: chosen.frequency,
                          duration: chosen.duration,
                        });
                      } else {
                        setForm({ ...form, medicationId: '' });
                      }
                    }}
                    className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Custom medicine</option>
                    {confirmedMeds.map((m) => (
                      <option key={m.medicationId} value={m.medicationId}>
                        {m.medicineName} {m.strength}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold">Medicine Name *</label>
                <input
                  required
                  value={form.medicineName}
                  onChange={(e) => setForm({ ...form, medicineName: e.target.value })}
                  className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Reminder Time *</label>
                  <input
                    type="time"
                    required
                    value={form.reminderTime}
                    onChange={(e) => setForm({ ...form, reminderTime: e.target.value })}
                    className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Dosage</label>
                  <input
                    value={form.dosage}
                    onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                    placeholder="e.g., 1 tablet"
                    className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Prescribed Frequency</label>
                  <input
                    value={form.prescribedFrequency}
                    onChange={(e) =>
                      setForm({ ...form, prescribedFrequency: e.target.value })
                    }
                    placeholder="e.g., Once daily"
                    className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Duration</label>
                  <input
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    placeholder="e.g., 30 days"
                    className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2 rounded-xl border border-[#CBB5FF] bg-[#FAF7FF] p-3 text-xs text-[#211746]">
                <input
                  type="checkbox"
                  required
                  checked={form.userConfirmedSchedule}
                  onChange={(e) =>
                    setForm({ ...form, userConfirmedSchedule: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#542B91]"
                />
                <span>
                  I confirm this exact reminder time matches my doctor’s or pharmacist’s
                  instructions.
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-[#CBB5FF] bg-white px-4 py-2 text-xs font-semibold text-[#542B91]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#542B91] px-5 py-2 text-xs font-semibold text-white"
                >
                  Save Confirmed Reminder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
