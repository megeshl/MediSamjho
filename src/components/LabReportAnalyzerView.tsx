import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { LabRangeStatus, LabReport, LanguageCode } from '../types';
import { VoicePlayer } from './VoicePlayer';

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];

const STATUS_META: Record<
  LabRangeStatus,
  { label: string; boxClass: string; badgeText: string }
> = {
  within_range: {
    label: 'Within Range',
    boxClass: 'border-emerald-200 bg-emerald-50/85 text-emerald-900',
    badgeText: 'text-emerald-700',
  },
  below_range: {
    label: 'Below Supplied Range',
    boxClass: 'border-amber-200 bg-amber-50/85 text-amber-950',
    badgeText: 'text-amber-800',
  },
  above_range: {
    label: 'Above Supplied Range',
    boxClass: 'border-amber-200 bg-amber-50/85 text-amber-950',
    badgeText: 'text-amber-800',
  },
  critical: {
    label: 'Critical Flag (Reported by Lab)',
    boxClass: 'border-red-300 bg-red-50/90 text-red-950',
    badgeText: 'text-red-700',
  },
  unverified: {
    label: 'Range Not Supplied',
    boxClass: 'border-slate-200 bg-slate-50/85 text-slate-900',
    badgeText: 'text-slate-700',
  },
};

export const LabReportAnalyzerView: React.FC = () => {
  const { user, language, setLanguage, labReports, saveLabReport, saveDocument } = useApp();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    mimeType: string;
    dataUrl: string;
  } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<LabReport | null>(
    labReports[0] || null
  );

  const handleFile = (file: File) => {
    setError(null);
    if (!ACCEPTED_TYPES.includes(file.type.toLowerCase())) {
      setError('Please upload a laboratory report as a PDF, JPG, or PNG file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds 10 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedFile({
        name: file.name,
        mimeType: file.type === 'image/jpg' ? 'image/jpeg' : file.type,
        dataUrl: String(reader.result || ''),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeLabReport = async (targetLang: LanguageCode = language) => {
    if (!selectedFile || !user) return;
    setError(null);
    setAnalyzing(true);
    try {
      const res = await fetch('/api/ai/analyze-lab-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileData: selectedFile.dataUrl,
          mimeType: selectedFile.mimeType,
          language: targetLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze laboratory report.');
      }

      const docId = `doc_lab_${Date.now()}`;
      const report: LabReport = {
        reportId: `lab_${Date.now()}`,
        userId: user.userId,
        documentId: docId,
        createdAt: new Date().toISOString(),
        ...data.report,
      };

      await saveDocument({
        documentId: docId,
        userId: user.userId,
        fileName: selectedFile.name,
        documentType: 'lab_report',
        mimeType: selectedFile.mimeType,
        uploadDate: new Date().toISOString(),
        processingStatus: 'analyzed',
        summary: `${report.tests.length} laboratory tests explained`,
        reportDate: report.reportDate,
        associatedRecordIds: [report.reportId],
        previewDataUrl: selectedFile.mimeType.startsWith('image/')
          ? selectedFile.dataUrl
          : undefined,
      });

      await saveLabReport(report);
      setActiveReport(report);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to understand this laboratory report. Please verify with your doctor.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#211746]">
              Lab Report Analyzer
            </h1>
            <p className="mt-1 text-sm text-[#211746]/75">
              Upload laboratory report PDFs or images to see test values alongside the lab’s own
              reference ranges in plain language.
            </p>
          </div>
          <select
            aria-label="Lab explanation language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="rounded-xl border border-[#CBB5FF] bg-white px-3 py-2 text-xs font-semibold text-[#211746]"
          >
            <option value="en">English</option>
            <option value="ta">தமிழ் (Tamil)</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#CBB5FF] bg-white px-4 py-2.5 text-sm font-semibold text-[#542B91] hover:bg-[#E8D8FF]/40"
          >
            <UploadCloud className="h-4 w-4" />
            <span>Choose Lab Report (PDF / JPG / PNG)</span>
          </button>

          {selectedFile && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#CBB5FF]/60 bg-[#FAF7FF] px-3.5 py-2">
              <span className="max-w-[220px] truncate text-xs font-semibold text-[#211746]">
                {selectedFile.name}
              </span>
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                aria-label="Remove selected lab report"
                className="text-[#542B91] hover:text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => void handleAnalyzeLabReport(language)}
                className="rounded-lg bg-[#542B91] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#3f1e70] disabled:opacity-60"
              >
                {analyzing ? 'Analyzing...' : 'Understand Report'}
              </button>
            </div>
          )}
        </div>

        {labReports.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#211746]/65">Saved reports:</span>
            {labReports.map((rep) => (
              <button
                key={rep.reportId}
                type="button"
                onClick={() => setActiveReport(rep)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeReport?.reportId === rep.reportId
                    ? 'bg-[#542B91] text-white'
                    : 'border border-[#CBB5FF] bg-white text-[#542B91]'
                }`}
              >
                {rep.labName.slice(0, 28)} ({rep.reportDate})
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {analyzing && (
        <div className="glass-panel rounded-3xl p-8 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#542B91]" />
          <p className="mt-3 font-display text-lg font-bold text-[#211746]">
            Understanding your laboratory report...
          </p>
          <p className="mt-1 text-sm text-[#211746]/70">
            Extracting measured values, units, and the reference ranges supplied by your laboratory.
          </p>
        </div>
      )}

      {!analyzing && !activeReport && (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <FlaskConical className="mx-auto h-10 w-10 text-[#542B91]/60" />
          <h2 className="mt-3 font-display text-lg font-bold text-[#211746]">
            No laboratory report selected
          </h2>
          <p className="mt-1 text-sm text-[#211746]/70">
            Upload a PDF or image of your blood test or metabolic panel above to get a calm,
            educational breakdown.
          </p>
        </div>
      )}

      {!analyzing && activeReport && (
        <div className="space-y-5">
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#211746]">
                  {activeReport.labName}
                </h2>
                <p className="text-xs text-[#211746]/65">
                  Report Date: <span className="font-mono">{activeReport.reportDate}</span>
                </p>
              </div>
              <span className="text-xs font-semibold text-[#542B91]">
                {activeReport.tests.length} Test Markers Extracted
              </span>
            </div>

            {activeReport.generalSummary && (
              <p className="text-sm leading-relaxed text-[#211746]/85">
                {activeReport.generalSummary}
              </p>
            )}

            <VoicePlayer
              title="Listen to Lab Report Summary"
              text={`${activeReport.generalSummary} ${activeReport.tests
                .map((t) => `${t.testName}: ${t.measuredValue} ${t.unit}. ${t.simpleExplanation}`)
                .join(' ')}`}
              language={language}
              onLanguageChange={(l) => setLanguage(l)}
              compact
            />

            <div className="rounded-xl border border-[#CBB5FF] bg-[#FAF7FF] px-4 py-3 text-xs font-medium text-[#211746]">
              Laboratory results must be interpreted by a qualified healthcare professional in the
              context of your health and medical history.
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {activeReport.tests.map((test) => {
              const meta = STATUS_META[test.rangeStatus] || STATUS_META.unverified;
              return (
                <article key={test.testId} className="glass-panel rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-base font-bold text-[#211746]">
                      {test.testName}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${meta.boxClass}`}
                    >
                      {test.rangeStatus === 'within_range' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5" />
                      )}
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#FAF7FF] p-3">
                    <div>
                      <p className="text-[11px] text-[#211746]/60">Measured Value</p>
                      <p className="mt-0.5 font-mono text-base font-bold text-[#211746] tabular-nums">
                        {test.measuredValue} <span className="text-xs font-normal">{test.unit}</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#211746]/60">Lab Reference Range</p>
                      <p className="mt-0.5 font-mono text-xs font-semibold text-[#542B91] tabular-nums">
                        {test.referenceRange}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-[#211746]/85">
                    {test.simpleExplanation}
                  </p>
                  <p className="text-xs leading-relaxed text-[#211746]/70">
                    {test.educationalNote}
                  </p>

                  {test.missingInfoNote && (
                    <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-800">
                      {test.missingInfoNote}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
