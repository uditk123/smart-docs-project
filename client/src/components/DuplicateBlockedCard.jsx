import { ArrowRight, FileText, Pencil, ShieldAlert, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function DuplicateBlockedCard({
  fileName,
  duplicateIssues = [],
  isExactFileDuplicate = false,
  onUploadAnother,
  onReviewAnyway,
}) {
  return (
    <div className="max-w-xl mx-auto pt-4 sm:pt-8">
      <div className="bg-white rounded-2xl border border-rose-200 shadow-[0_4px_20px_-4px_rgba(244,63,94,0.10)] overflow-hidden">
        {/* Top Rose Accent Strip */}
        <div className="px-6 py-5 bg-rose-50/70 border-b border-rose-100 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">Duplicate Invoice Blocked</h2>
            <p className="text-xs text-rose-700 mt-0.5">
              This invoice was stopped automatically to prevent double payment.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {fileName && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600 max-w-full">
              <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate font-medium">{fileName}</span>
            </div>
          )}

          <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-4 space-y-2">
            {duplicateIssues.map((issue, idx) => (
              <p key={idx} className="text-xs sm:text-sm text-rose-950 leading-relaxed">
                {issue.message}
              </p>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onUploadAnother}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-500 text-white text-xs sm:text-sm font-semibold hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition"
              >
                <Upload className="w-4 h-4" />
                Upload Another Invoice
              </button>

              <Link
                to="/saved-invoices"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-orange-200 bg-orange-50/60 text-xs sm:text-sm font-semibold text-orange-800 hover:bg-orange-100/70 transition"
              >
                View Saved Invoices
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {!isExactFileDuplicate && onReviewAnyway && (
              <button
                type="button"
                onClick={onReviewAnyway}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 transition"
              >
                <Pencil className="w-3.5 h-3.5" />
                Review &amp; Edit Anyway
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
