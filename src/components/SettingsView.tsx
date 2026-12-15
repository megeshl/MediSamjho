import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, ShieldCheck, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { LanguageCode } from '../types';

export const SettingsView: React.FC = () => {
  const {
    user,
    isDemoMode,
    language,
    setLanguage,
    updateProfile,
    clearAllDocuments,
    deleteAccount,
    setActiveTab,
    requestNotificationPermission,
  } = useApp();

  const [name, setName] = useState(user?.name || '');
  const [voiceSpeed, setVoiceSpeed] = useState(user?.preferences.voiceSpeed || 1);
  const [largeTextMode, setLargeTextMode] = useState(
    user?.preferences.largeTextMode || false
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    user?.preferences.notificationsEnabled || false
  );
  const [consentDataProcessing, setConsentDataProcessing] = useState(
    user?.preferences.consentDataProcessing ?? true
  );
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedBanner(null);
    await updateProfile({
      name,
      preferredLanguage: language,
      preferences: {
        voiceSpeed,
        largeTextMode,
        notificationsEnabled,
        consentDataProcessing,
      },
    });
    setSavedBanner('Profile, language, and accessibility preferences saved.');
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-3xl p-6">
        <h1 className="font-display text-2xl font-bold text-[#211746]">
          Settings &amp; Privacy
        </h1>
        <p className="mt-1 text-sm text-[#211746]/75">
          Manage your profile, regional language, elderly-friendly readability options, and privacy
          controls.
        </p>
      </div>

      {savedBanner && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      <form onSubmit={handleSaveSettings} className="grid gap-6 lg:grid-cols-2">
        {/* Profile */}
        <section className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#211746]">Profile</h2>

          <div>
            <label className="mb-1 block text-xs font-semibold">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Email Address</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full rounded-xl border border-[#CBB5FF]/60 bg-[#FAF7FF] px-3.5 py-2.5 text-sm text-[#211746]/70"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Preferred Explanation Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3.5 py-2.5 text-sm"
            >
              <option value="en">English</option>
              <option value="ta">Tamil (தமிழ்)</option>
              <option value="hi">Hindi (हिन्दी)</option>
            </select>
          </div>
        </section>

        {/* Preferences & Accessibility */}
        <section className="glass-panel rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#211746]">
            Voice, Notification &amp; Accessibility Preferences
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold">Default Voice Speed</label>
            <select
              value={voiceSpeed}
              onChange={(e) => setVoiceSpeed(Number(e.target.value))}
              className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3.5 py-2.5 text-sm font-mono"
            >
              <option value={0.75}>0.75x (Slower · Recommended for seniors)</option>
              <option value={1}>1.0x (Normal)</option>
              <option value={1.25}>1.25x (Faster)</option>
            </select>
          </div>

          <label className="flex items-start gap-3 rounded-2xl bg-[#FAF7FF] p-3.5 text-sm">
            <input
              type="checkbox"
              checked={largeTextMode}
              onChange={(e) => setLargeTextMode(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#542B91]"
            />
            <div>
              <span className="font-semibold text-[#211746]">Large Text Accessibility Mode</span>
              <p className="text-xs text-[#211746]/70">
                Increases readable font sizes across explanations, dosages, and buttons.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-2xl bg-[#FAF7FF] p-3.5 text-sm">
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={async (e) => {
                const checked = e.target.checked;
                if (checked) {
                  await requestNotificationPermission();
                }
                setNotificationsEnabled(checked);
              }}
              className="mt-0.5 h-4 w-4 accent-[#542B91]"
            />
            <div>
              <span className="font-semibold text-[#211746]">Browser Reminder Alerts</span>
              <p className="text-xs text-[#211746]/70">
                Display desktop notifications when your confirmed reminder time arrives while the
                app is open.
              </p>
            </div>
          </label>

          <div className="pt-2">
            <button
              type="submit"
              className="rounded-xl bg-[#542B91] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3f1e70]"
            >
              Save Preferences
            </button>
          </div>
        </section>
      </form>

      {/* Privacy & Data Governance */}
      <section className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#542B91]" />
          <h2 className="font-display text-lg font-bold text-[#211746]">
            Privacy, Consent &amp; Account Deletion
          </h2>
        </div>

        <label className="flex items-start gap-3 rounded-2xl bg-[#FAF7FF] p-4 text-sm">
          <input
            type="checkbox"
            checked={consentDataProcessing}
            onChange={(e) => setConsentDataProcessing(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#542B91]"
          />
          <div>
            <span className="font-semibold text-[#211746]">
              Document Explanation Consent
            </span>
            <p className="text-xs text-[#211746]/70">
              I consent to MediSamjho processing uploaded prescriptions and laboratory reports
              solely to generate educational explanations in my chosen language.
            </p>
          </div>
        </label>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab('caregiver')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBB5FF] bg-white px-4 py-2.5 text-xs font-semibold text-[#542B91]"
          >
            <Lock className="h-3.5 w-3.5" />
            Manage Caregiver Permissions
          </button>

          <button
            type="button"
            onClick={() => {
              void clearAllDocuments();
              setSavedBanner('All uploaded documents cleared from your document history.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete All Uploaded Documents
          </button>

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {isDemoMode ? 'Reset & Exit Demo' : 'Delete Account & All Data'}
          </button>
        </div>
      </section>

      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#211746]/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel w-full max-w-md rounded-3xl p-6">
            <h2 className="font-display text-lg font-bold text-[#211746]">
              {isDemoMode ? 'Exit Demo Session?' : 'Permanently Delete Account?'}
            </h2>
            <p className="mt-2 text-sm text-[#211746]/80">
              {isDemoMode
                ? 'This will close the synthetic demonstration workspace and return to the welcome page.'
                : 'This permanently deletes your profile, prescriptions, lab reports, medications, reminders, and caregiver access grants.'}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="rounded-xl border border-[#CBB5FF] bg-white px-4 py-2 text-xs font-semibold text-[#542B91]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteOpen(false);
                  void deleteAccount();
                }}
                className="rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white"
              >
                {isDemoMode ? 'Exit Demo' : 'Confirm Permanent Deletion'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
