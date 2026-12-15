import React, { useState } from 'react';
import { Eye, FileText, FolderClock, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MedicalDocument } from '../types';

export const MedicalHistoryView: React.FC = () => {
  const { medicalDocuments, medications, labReports, deleteDocument, setActiveTab } = useApp();
  const [viewingDoc, setViewingDoc] = useState<MedicalDocument | null>(null);

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#211746]">
              Medical Document History
            </h1>
            <p className="mt-1 text-sm text-[#211746]/75">
              Review, inspect, or delete your uploaded prescriptions and laboratory reports.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('prescription-analyzer')}
              className="rounded-xl bg-[#542B91] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3f1e70]"
            >
              Upload Prescription
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('lab-analyzer')}
              className="rounded-xl border border-[#CBB5FF] bg-white px-4 py-2 text-xs font-semibold text-[#542B91]"
            >
              Upload Lab Report
            </button>
          </div>
        </div>
      </div>

      {medicalDocuments.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <FolderClock className="mx-auto h-10 w-10 text-[#542B91]/60" />
          <h2 className="mt-3 font-display text-lg font-bold text-[#211746]">
            No uploaded documents yet
          </h2>
          <p className="mt-1 text-sm text-[#211746]/70">
            Analyzed prescriptions and laboratory reports will appear here with full deletion
            control.
          </p>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden rounded-3xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#CBB5FF]/40 bg-[#FAF7FF]/80 text-xs font-semibold text-[#542B91]">
                <tr>
                  <th className="px-5 py-3.5">Document Name</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Upload Date</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Associated Records</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBB5FF]/30">
                {medicalDocuments.map((doc) => {
                  const linkedMeds = medications.filter((m) =>
                    doc.associatedRecordIds.includes(m.medicationId)
                  );
                  const linkedLab = labReports.find((r) =>
                    doc.associatedRecordIds.includes(r.reportId)
                  );
                  return (
                    <tr key={doc.documentId} className="hover:bg-[#FAF7FF]/60">
                      <td className="px-5 py-4 font-semibold text-[#211746]">
                        <div className="flex items-center gap-2.5">
                          <FileText className="h-4 w-4 shrink-0 text-[#542B91]" />
                          <span className="max-w-[240px] truncate">{doc.fileName}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#211746]/80">
                        {doc.documentType === 'lab_report' ? 'Laboratory Report' : 'Prescription'}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-[#211746]/75 tabular-nums">
                        {new Date(doc.uploadDate).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold text-emerald-700 capitalize">
                        {doc.processingStatus.replace('_', ' ')}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#211746]/80">
                        {linkedMeds.length > 0
                          ? linkedMeds.map((m) => m.medicineName).join(', ')
                          : linkedLab
                          ? `${linkedLab.tests.length} lab tests`
                          : doc.summary}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setViewingDoc(doc)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#CBB5FF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#542B91] hover:bg-[#E8D8FF]/40"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteDocument(doc.documentId)}
                            aria-label={`Delete ${doc.fileName}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewingDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#211746]/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-panel relative w-full max-w-lg rounded-3xl p-6 space-y-4">
            <button
              type="button"
              onClick={() => setViewingDoc(null)}
              aria-label="Close document preview"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-[#542B91]"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="font-display text-lg font-bold text-[#211746] pr-8">
              {viewingDoc.fileName}
            </h2>
            <p className="text-xs text-[#211746]/70">
              {viewingDoc.documentType === 'lab_report' ? 'Laboratory Report' : 'Prescription'} ·
              Uploaded {new Date(viewingDoc.uploadDate).toLocaleString()}
            </p>

            {viewingDoc.prescriberInfo && (
              <p className="text-xs font-semibold text-[#542B91]">
                {viewingDoc.prescriberInfo}
              </p>
            )}

            <p className="rounded-xl bg-[#FAF7FF] p-3 text-sm text-[#211746]">
              {viewingDoc.summary}
            </p>

            {viewingDoc.previewDataUrl && (
              <img
                src={viewingDoc.previewDataUrl}
                alt={viewingDoc.fileName}
                className="max-h-72 w-full rounded-2xl border border-[#CBB5FF]/50 object-contain bg-white"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
