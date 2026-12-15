import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Pill,
  ShieldAlert,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CaregiverPermissions } from '../types';

export const CaregiverDashboardView: React.FC = () => {
  const {
    caregiverGrants,
    sharedWithMe,
    saveCaregiverGrant,
    latestSafetyCheck,
    isDemoMode,
  } = useApp();

  const [mode, setMode] = useState<'manage' | 'caregiver-view'>('manage');
  const [caregiverName, setCaregiverName] = useState('');
  const [caregiverEmail, setCaregiverEmail] = useState('');
  const [relationship, setRelationship] = useState('Family Caregiver');
  const [permissions, setPermissions] = useState<CaregiverPermissions>({
    medications: true,
    reminders: true,
    documents: false,
    safetyAlerts: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await saveCaregiverGrant({
        caregiverEmail,
        caregiverName,
        relationship,
        permissions,
        consentStatus: 'active',
      });
      setCaregiverName('');
      setCaregiverEmail('');
      setFeedback('Caregiver consent granted with selected role-based permissions.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#211746]">
              Caregiver Access &amp; Family Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#211746]/75">
              Role-based sharing with explicit patient consent. Caregivers only see the specific
              sections you approve.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-[#E8D8FF]/45 p-1">
            <button
              type="button"
              onClick={() => setMode('manage')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                mode === 'manage'
                  ? 'bg-white text-[#211746] shadow-xs'
                  : 'text-[#542B91] hover:text-[#211746]'
              }`}
            >
              Manage My Caregivers
            </button>
            <button
              type="button"
              onClick={() => setMode('caregiver-view')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                mode === 'caregiver-view'
                  ? 'bg-white text-[#211746] shadow-xs'
                  : 'text-[#542B91] hover:text-[#211746]'
              }`}
            >
              Caregiver View ({sharedWithMe.length})
            </button>
          </div>
        </div>
      </div>

      {mode === 'manage' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleGrant}
            className="glass-panel rounded-3xl p-6 space-y-4 lg:col-span-5"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-[#542B91]" />
              <h2 className="font-display text-lg font-bold text-[#211746]">
                Grant Consent to a Caregiver
              </h2>
            </div>

            {feedback && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                {feedback}
              </p>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold">Caregiver Name *</label>
              <input
                required
                value={caregiverName}
                onChange={(e) => setCaregiverName(e.target.value)}
                placeholder="e.g., Karthik Sundaram"
                className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Caregiver Email *</label>
              <input
                type="email"
                required
                value={caregiverEmail}
                onChange={(e) => setCaregiverEmail(e.target.value)}
                placeholder="caregiver@example.com"
                className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Relationship</label>
              <input
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                placeholder="Son / Daughter / Spouse / Nurse"
                className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2 rounded-2xl bg-[#FAF7FF] p-4">
              <p className="text-xs font-semibold text-[#542B91]">
                Approved Permissions (Granular Consent)
              </p>
              {(
                [
                  ['medications', 'Approved Medication List'],
                  ['reminders', 'Upcoming Reminders & Adherence Summary'],
                  ['safetyAlerts', 'Medication Safety & Interaction Alerts'],
                  ['documents', 'Uploaded Medical Documents'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-xs text-[#211746]">
                  <input
                    type="checkbox"
                    checked={permissions[key]}
                    onChange={(e) =>
                      setPermissions({ ...permissions, [key]: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#542B91]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#542B91] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3f1e70]"
            >
              {submitting ? 'Granting access...' : 'Grant Caregiver Access'}
            </button>
          </form>

          <div className="glass-panel rounded-3xl p-6 space-y-4 lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-[#211746]">
              Authorized &amp; Revoked Caregivers
            </h2>
            {caregiverGrants.length === 0 ? (
              <div className="rounded-2xl bg-[#FAF7FF] p-8 text-center">
                <Users className="mx-auto h-8 w-8 text-[#542B91]/50" />
                <p className="mt-2 text-sm text-[#211746]/70">
                  No caregivers have been granted access to your records.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {caregiverGrants.map((grant) => (
                  <div
                    key={grant.accessId}
                    className="rounded-2xl border border-[#CBB5FF]/50 bg-white/85 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-base font-bold text-[#211746]">
                          {grant.caregiverName}
                        </p>
                        <p className="text-xs text-[#211746]/70">
                          {grant.caregiverEmail} · {grant.relationship}
                        </p>
                      </div>
                      <span
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          grant.consentStatus === 'active'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {grant.consentStatus === 'active' ? 'Active Consent' : 'Revoked'}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#211746]/75">
                      <span>Medications: {grant.permissions.medications ? 'Allowed' : 'Hidden'}</span>
                      <span>·</span>
                      <span>Reminders: {grant.permissions.reminders ? 'Allowed' : 'Hidden'}</span>
                      <span>·</span>
                      <span>Safety Alerts: {grant.permissions.safetyAlerts ? 'Allowed' : 'Hidden'}</span>
                      <span>·</span>
                      <span>Documents: {grant.permissions.documents ? 'Allowed' : 'Hidden'}</span>
                    </div>

                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          void saveCaregiverGrant({
                            accessId: grant.accessId,
                            caregiverEmail: grant.caregiverEmail,
                            caregiverName: grant.caregiverName,
                            relationship: grant.relationship,
                            permissions: grant.permissions,
                            consentStatus:
                              grant.consentStatus === 'active' ? 'revoked' : 'active',
                          })
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          grant.consentStatus === 'active'
                            ? 'border border-red-200 bg-red-50 text-red-800 hover:bg-red-100'
                            : 'bg-[#542B91] text-white'
                        }`}
                      >
                        {grant.consentStatus === 'active' ? 'Revoke Access' : 'Restore Access'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {mode === 'caregiver-view' && (
        <div className="space-y-6">
          {sharedWithMe.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center">
              <Lock className="mx-auto h-10 w-10 text-[#542B91]/50" />
              <h2 className="mt-3 font-display text-lg font-bold text-[#211746]">
                No shared patient records
              </h2>
              <p className="mt-1 text-sm text-[#211746]/70">
                When a family member grants caregiver access to your email address, their approved
                summaries appear here.
              </p>
            </div>
          ) : (
            sharedWithMe.map((entry) => {
              const safetyList =
                entry.interactionChecks[0]?.results ||
                (isDemoMode ? latestSafetyCheck?.results || [] : []);
              const totalLogs = entry.reminders.flatMap((r) => r.logs);
              const takenCount = totalLogs.filter((l) => l.status === 'taken').length;
              const adherencePct =
                totalLogs.length > 0 ? Math.round((takenCount / totalLogs.length) * 100) : null;

              return (
                <div key={entry.grant.accessId} className="glass-panel rounded-3xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CBB5FF]/40 pb-4">
                    <div>
                      <p className="text-xs font-semibold text-[#542B91]">
                        Caregiver View · {entry.grant.relationship}
                      </p>
                      <h2 className="font-display text-xl font-bold text-[#211746]">
                        {entry.grant.patientName}
                      </h2>
                      <p className="text-xs text-[#211746]/65">{entry.grant.patientEmail}</p>
                    </div>
                    {adherencePct !== null && entry.grant.permissions.reminders && (
                      <div className="rounded-xl bg-[#FAF7FF] px-4 py-2 text-right">
                        <p className="text-[11px] text-[#211746]/65">Logged Adherence</p>
                        <p className="font-mono text-lg font-bold text-[#542B91] tabular-nums">
                          {adherencePct}% ({takenCount}/{totalLogs.length})
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    {/* Medications */}
                    <div className="rounded-2xl border border-[#CBB5FF]/40 bg-white/85 p-4">
                      <div className="flex items-center gap-2 font-display text-sm font-bold text-[#211746]">
                        <Pill className="h-4 w-4 text-[#542B91]" />
                        <span>Approved Medication List</span>
                      </div>
                      {!entry.grant.permissions.medications ? (
                        <p className="mt-3 text-xs text-[#211746]/65">
                          Not shared by patient.
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-2 text-xs">
                          {entry.medications
                            .filter((m) => m.confirmationStatus === 'confirmed')
                            .map((m) => (
                              <li key={m.medicationId} className="rounded-lg bg-[#FAF7FF] p-2.5">
                                <strong>
                                  {m.medicineName} {m.strength}
                                </strong>{' '}
                                — {m.dosage}, {m.frequency}
                              </li>
                            ))}
                        </ul>
                      )}
                    </div>

                    {/* Reminders */}
                    <div className="rounded-2xl border border-[#CBB5FF]/40 bg-white/85 p-4">
                      <div className="flex items-center gap-2 font-display text-sm font-bold text-[#211746]">
                        <Clock className="h-4 w-4 text-[#542B91]" />
                        <span>Upcoming Reminders</span>
                      </div>
                      {!entry.grant.permissions.reminders ? (
                        <p className="mt-3 text-xs text-[#211746]/65">
                          Not shared by patient.
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-2 text-xs">
                          {entry.reminders.map((r) => (
                            <li
                              key={r.reminderId}
                              className="flex items-center justify-between rounded-lg bg-[#FAF7FF] p-2.5"
                            >
                              <span>
                                <strong>{r.medicineName}</strong> · {r.dosage}
                              </span>
                              <span className="font-mono font-semibold text-[#542B91]">
                                {r.reminderTime}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Safety Alerts */}
                    <div className="rounded-2xl border border-[#CBB5FF]/40 bg-white/85 p-4">
                      <div className="flex items-center gap-2 font-display text-sm font-bold text-[#211746]">
                        <ShieldAlert className="h-4 w-4 text-[#542B91]" />
                        <span>Safety Alerts</span>
                      </div>
                      {!entry.grant.permissions.safetyAlerts ? (
                        <p className="mt-3 text-xs text-[#211746]/65">
                          Not shared by patient.
                        </p>
                      ) : safetyList.filter((s) => s.category === 'RED' || s.category === 'AMBER')
                          .length === 0 ? (
                        <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-800">
                          <CheckCircle2 className="h-4 w-4" />
                          No Red/Amber alerts currently flagged.
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-2 text-xs">
                          {safetyList
                            .filter((s) => s.category === 'RED' || s.category === 'AMBER')
                            .slice(0, 3)
                            .map((s) => (
                              <li
                                key={s.pairId}
                                className="rounded-lg bg-amber-50 p-2.5 text-amber-950"
                              >
                                <strong>
                                  [{s.category}] {s.medicineA} + {s.medicineB}:
                                </strong>{' '}
                                {s.description}
                              </li>
                            ))}
                        </ul>
                      )}
                    </div>

                    {/* Approved Documents */}
                    <div className="rounded-2xl border border-[#CBB5FF]/40 bg-white/85 p-4">
                      <div className="flex items-center gap-2 font-display text-sm font-bold text-[#211746]">
                        <FileText className="h-4 w-4 text-[#542B91]" />
                        <span>Approved Medical Documents</span>
                      </div>
                      {!entry.grant.permissions.documents ? (
                        <p className="mt-3 text-xs text-[#211746]/65">
                          Not shared by patient.
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-2 text-xs">
                          {entry.medicalDocuments.map((d) => (
                            <li key={d.documentId} className="rounded-lg bg-[#FAF7FF] p-2.5">
                              <strong>{d.fileName}</strong> · {d.summary}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
