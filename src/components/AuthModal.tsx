import React, { useState } from 'react';
import { X, ShieldCheck, Sparkles, ArrowRight, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { LanguageCode } from '../types';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    login,
    signup,
    enterDemoMode,
  } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>('en');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const isSignup = authModalMode === 'signup';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isSignup) {
        await signup(name, email, password, preferredLanguage);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#211746]/45 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="glass-panel relative w-full max-w-md rounded-3xl p-6 sm:p-8">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close authentication modal"
          className="absolute right-5 top-5 rounded-xl p-2 text-[#542B91] transition hover:bg-[#E8D8FF]/50"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6">
          <p className="text-xs font-semibold tracking-wide text-[#542B91]">
            MediSamjho Account
          </p>
          <h2
            id="auth-modal-title"
            className="mt-1 font-display text-2xl font-bold text-[#211746]"
          >
            {isSignup ? 'Create your health companion' : 'Welcome back'}
          </h2>
          <p className="mt-1 text-sm text-[#211746]/70">
            {isSignup
              ? 'Save your verified medications, reminders, and caregiver settings.'
              : 'Sign in to access your prescriptions, safety alerts, and reminders.'}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-[#E8D8FF]/45 p-1">
          <button
            type="button"
            onClick={() => {
              setError(null);
              openAuthModal('signup');
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              isSignup
                ? 'bg-white text-[#211746] shadow-sm'
                : 'text-[#542B91] hover:text-[#211746]'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              openAuthModal('login');
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              !isSignup
                ? 'bg-white text-[#211746] shadow-sm'
                : 'text-[#542B91] hover:text-[#211746]'
            }`}
          >
            Sign In
          </button>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignup && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#211746]">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Meenakshi Devi"
                className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3.5 py-2.5 text-sm text-[#211746] placeholder:text-[#211746]/40 focus:outline-none focus:ring-2 focus:ring-[#542B91]"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#211746]">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3.5 py-2.5 text-sm text-[#211746] placeholder:text-[#211746]/40 focus:outline-none focus:ring-2 focus:ring-[#542B91]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#211746]">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3.5 py-2.5 text-sm text-[#211746] placeholder:text-[#211746]/40 focus:outline-none focus:ring-2 focus:ring-[#542B91]"
            />
          </div>

          {isSignup && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#211746]">
                Preferred Explanation Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
                className="w-full rounded-xl border border-[#CBB5FF] bg-white px-3.5 py-2.5 text-sm text-[#211746] focus:outline-none focus:ring-2 focus:ring-[#542B91]"
              >
                <option value="en">English</option>
                <option value="ta">Tamil (தமிழ்)</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#542B91] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3f1e70] disabled:opacity-60"
          >
            <span>{submitting ? 'Please wait...' : isSignup ? 'Create Account' : 'Sign In'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#CBB5FF]/50" />
          <span className="text-xs text-[#211746]/50">or explore safely</span>
          <div className="h-px flex-1 bg-[#CBB5FF]/50" />
        </div>

        <button
          type="button"
          onClick={enterDemoMode}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#CBB5FF] bg-[#FAF7FF] px-4 py-2.5 text-sm font-semibold text-[#542B91] transition hover:bg-[#E8D8FF]/50"
        >
          <Sparkles className="h-4 w-4" />
          <span>Try Demo Mode (Synthetic Sample Data)</span>
        </button>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-[#211746]/60">
          <ShieldCheck className="h-3.5 w-3.5 text-[#542B91]" />
          <span>Your personal records remain private and under your control.</span>
        </p>
      </div>
    </div>
  );
};
