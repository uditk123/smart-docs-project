import { AlertTriangle, CheckCircle2, RefreshCw, ShieldAlert } from 'lucide-react';
import { formatUserMessage } from '../api/httpClient';

export default function IssuesPanel({
  issues = [],
  triageStatus,
  aiUnavailable = false,
  aiMessage = null,
  onRetryAi,
  isExtracting = false,
}) {
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  const cleanAiMessage = formatUserMessage(
    aiMessage,
    'The AI extraction service is temporarily busy. Please retry in a few seconds, or enter the invoice details manually below.'
  );

  return (
    <div className="space-y-2.5">
      {aiUnavailable && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-amber-950 space-y-0.5">
            <p className="font-semibold">Automatic Extraction Unavailable</p>
            <p className="text-amber-800 leading-relaxed">{cleanAiMessage}</p>
          </div>
          {onRetryAi && (
            <button
              type="button"
              onClick={onRetryAi}
              disabled={isExtracting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 disabled:opacity-50 transition shrink-0 self-start sm:self-center"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isExtracting ? 'animate-spin' : ''}`} />
              Retry AI Extraction
            </button>
          )}
        </div>
      )}

      {issues.length === 0 && triageStatus === 'safe_to_approve' ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Verified: all line-item math, totals, dates, and duplicate checks passed.</span>
        </div>
      ) : (
        <div
          className={`rounded-xl border p-3.5 space-y-2 ${
            triageStatus === 'blocked'
              ? 'bg-rose-50/70 border-rose-200'
              : 'bg-amber-50/70 border-amber-200'
          }`}
        >
          {errors.map((issue, idx) => (
            <div
              key={`err-${issue.field}-${idx}`}
              className="flex items-start gap-2 text-xs text-rose-900"
            >
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{formatUserMessage(issue.message)}</span>
            </div>
          ))}
          {warnings.map((issue, idx) => (
            <div
              key={`warn-${issue.field}-${idx}`}
              className="flex items-start gap-2 text-xs text-amber-950"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{formatUserMessage(issue.message)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
