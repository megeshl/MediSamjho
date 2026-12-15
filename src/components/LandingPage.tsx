import React from 'react';
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  FileText,
  HeartPulse,
  Languages,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const LandingPage: React.FC = () => {
  const { openAuthModal, enterDemoMode } = useApp();

  return (
    <div className="medisamjho-ambient-bg min-h-screen text-[#211746]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#CBB5FF]/40 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-[#542B91] whitespace-nowrap shrink-0"
          >
            MediSamjho
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#211746]/80">
            <a
              href="#how-it-works"
              className="hover:text-[#542B91] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#capabilities"
              className="hover:text-[#542B91] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#safety"
              className="hover:text-[#542B91] transition-colors whitespace-nowrap shrink-0"
            >
              Safety
            </a>
            <a
              href="#caregivers"
              className="hover:text-[#542B91] transition-colors whitespace-nowrap shrink-0"
            >
              Caregivers
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => openAuthModal('signup')}
              className="rounded-xl bg-[#542B91] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3f1e70] whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-6 pb-16 pt-12 lg:pb-24 lg:pt-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-semibold tracking-wide text-[#542B91]">
                Your prescription, explained in your language, with safety checks.
              </p>
              <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-[#211746] text-balance sm:text-5xl lg:text-[54px]">
                Understand your medicines. Stay informed. Stay safer.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#211746]/80 sm:text-lg">
                Your personal AI healthcare companion that explains prescriptions and medical reports
                in English, Tamil, and Hindi—while checking confirmed medicines for safety risks and
                helping families keep track together.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#542B91] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#542B91]/20 transition hover:bg-[#3f1e70] whitespace-nowrap"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={enterDemoMode}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#CBB5FF] bg-white/85 px-6 py-3.5 text-sm font-semibold text-[#542B91] transition hover:bg-[#E8D8FF]/50 whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Try Demo</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="px-3 py-3 text-sm font-semibold text-[#211746]/75 underline-offset-4 hover:text-[#542B91] hover:underline whitespace-nowrap"
                >
                  Sign In
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#211746]/70">
                <span>English · தமிழ் · हिन्दी</span>
                <span aria-hidden="true">·</span>
                <span>Human verification before saving</span>
                <span aria-hidden="true">·</span>
                <span>Validated interaction database</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="glass-panel relative h-full overflow-hidden rounded-3xl p-3">
                <img
                  src="/src/assets/images/hero_medisamjho_companion_1797348369644.jpg"
                  alt="MediSamjho frosted-glass medical tablet showing a clear prescription and ECG wave alongside a medicine bottle"
                  referrerPolicy="no-referrer"
                  className="h-full min-h-[280px] w-full rounded-2xl object-cover"
                />
              </div>
            </div>
          </div>

          {/* Core Values Bar */}
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <div className="glass-panel rounded-2xl p-6">
              <p className="text-xs font-semibold tracking-wider text-[#542B91]">01 · Understand</p>
              <h2 className="mt-2 font-display text-xl font-bold text-[#211746]">
                Plain-language clarity
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#211746]/75">
                Turn handwritten prescriptions and dense laboratory numbers into calm, readable
                explanations and spoken audio in your language.
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-6">
              <p className="text-xs font-semibold tracking-wider text-[#542B91]">02 · Verify</p>
              <h2 className="mt-2 font-display text-xl font-bold text-[#211746]">
                Safety checks across doctors
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#211746]/75">
                Detect duplicate active ingredients and check confirmed medicines against a validated
                clinical interaction database before taking them together.
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-6">
              <p className="text-xs font-semibold tracking-wider text-[#542B91]">03 · Remember</p>
              <h2 className="mt-2 font-display text-xl font-bold text-[#211746]">
                Schedules &amp; family care
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#211746]/75">
                Confirm daily reminder times, log taken doses, and share approved summaries with
                trusted family caregivers.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-16">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#542B91]">How MediSamjho Works</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#211746] text-balance">
              Built with a verification gate at every step
            </h2>
            <p className="mt-3 text-base text-[#211746]/75">
              AI assists with reading and explaining—never guessing missing dosages or replacing
              your doctor’s judgment.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-4">
            {[
              {
                step: '01',
                icon: FileText,
                title: 'Upload Prescription or Lab Report',
                desc: 'Drop a JPG, PNG, or PDF from any clinic or diagnostic center.',
              },
              {
                step: '02',
                icon: CheckCircle2,
                title: 'Review & Confirm Extracted Text',
                desc: 'Unclear handwriting is flagged for you to verify—never auto-saved blindly.',
              },
              {
                step: '03',
                icon: Languages,
                title: 'Read & Listen in Your Language',
                desc: 'Understand dosage timing and test ranges in English, Tamil, or Hindi.',
              },
              {
                step: '04',
                icon: ShieldCheck,
                title: 'Run Safety & Reminder Checks',
                desc: 'Spot duplicate ingredients, review validated interactions, and confirm reminders.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="glass-panel-soft rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#542B91]">
                      Step {item.step}
                    </span>
                    <Icon className="h-5 w-5 text-[#542B91]" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[#211746]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#211746]/75">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Key Feature Showcase */}
        <section id="capabilities" className="mx-auto max-w-7xl px-6 py-16">
          <div className="grid gap-8 lg:grid-cols-3">
            <article className="glass-panel flex flex-col overflow-hidden rounded-3xl">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#E8D8FF]/40">
                <img
                  src="/src/assets/images/feature_prescription_scan_1797348369643.jpg"
                  alt="Prescription OCR scanner lens extracting clear dosage instructions"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="font-display text-xl font-bold text-[#211746]">
                  Prescription &amp; Lab Report Analyzer
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#211746]/75">
                  Extracts medicine strength, dosage, frequency, and lab reference ranges while
                  highlighting any illegible fields that need pharmacist confirmation.
                </p>
              </div>
            </article>

            <article className="glass-panel flex flex-col overflow-hidden rounded-3xl">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#D9E8FF]/40">
                <img
                  src="/src/assets/images/feature_safety_shield_1797348372195.jpg"
                  alt="Frosted glass safety shield protecting two medication capsules"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="font-display text-xl font-bold text-[#211746]">
                  Medication Safety &amp; Interaction Checker
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#211746]/75">
                  Uses a validated clinical drug monograph index—never AI guesswork—to catch
                  duplicate active ingredients and flag interactions across prescriptions.
                </p>
              </div>
            </article>

            <article className="glass-panel flex flex-col overflow-hidden rounded-3xl">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F8DDF2]/40">
                <img
                  src="/src/assets/images/feature_voice_multilingual_1797348372678.jpg"
                  alt="Studio microphone with soft lavender and pink soundwave rings"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="font-display text-xl font-bold text-[#211746]">
                  Multilingual Voice Companion
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#211746]/75">
                  Designed for elderly patients and families with limited English comfort—listen to
                  clear instructions in English, Tamil, or Hindi with adjustable speed.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* Trust, Safety & Caregivers */}
        <section id="safety" className="mx-auto max-w-7xl px-6 py-16">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="glass-panel rounded-3xl p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#542B91]/10 text-[#542B91]">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold text-[#211746]">
                Clinical Guardrails First
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-[#211746]/80">
                <li className="flex items-start gap-2.5">
                  <HeartPulse className="mt-0.5 h-4 w-4 shrink-0 text-[#542B91]" />
                  <span>Never diagnoses diseases, prescribes medicines, or alters doses.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#542B91]" />
                  <span>
                    Uncertain OCR lines are never converted into active medication records without
                    your explicit verification.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#542B91]" />
                  <span>
                    Interaction checks explicitly show database sources and state when status
                    cannot be verified.
                  </span>
                </li>
              </ul>
            </div>

            <div id="caregivers" className="glass-panel rounded-3xl p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#542B91]/10 text-[#542B91]">
                <Users className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold text-[#211746]">
                Consent-Based Caregiver Access
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#211746]/80">
                Managing prescriptions for elderly parents across multiple specialists is stressful.
                MediSamjho lets patients grant or revoke granular caregiver access to approved
                medication lists, reminders, documents, and safety alerts.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={enterDemoMode}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#542B91] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3f1e70]"
                >
                  <BellRing className="h-4 w-4" />
                  <span>Explore Patient &amp; Caregiver Demo</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#CBB5FF]/40 bg-white/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-base font-bold text-[#542B91]">MediSamjho</p>
            <p className="mt-1 text-sm text-[#211746]/75">
              “Every patient deserves to understand their own medicine.”
            </p>
          </div>
          <p className="max-w-xl text-xs leading-relaxed text-[#211746]/65">
            MediSamjho provides educational information and medication support. It does not replace
            professional medical advice, diagnosis or treatment. For severe or emergency symptoms,
            seek urgent medical attention immediately.
          </p>
        </div>
      </footer>
    </div>
  );
};
