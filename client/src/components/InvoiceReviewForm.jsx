import {
  Calculator,
  Check,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { getFieldSeverity, round2 } from '../utils/validator';
import { formatCurrency } from '../utils/formatters';
import TriageBadge from './TriageBadge';
import IssuesPanel from './IssuesPanel';

function fieldClass(severity) {
  if (severity === 'error') {
    return 'border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-100';
  }
  if (severity === 'warning') {
    return 'border-amber-300 bg-amber-50/40 focus:border-amber-500 focus:ring-amber-100';
  }
  return 'border-orange-200/80 bg-white focus:border-orange-400 focus:ring-orange-100';
}

export default function InvoiceReviewForm({
  draft,
  onChangeDraft,
  validation,
  aiUnavailable,
  aiMessage,
  serverError,
  isExtracting,
  isSaving,
  onRetryAi,
  onResetDraft,
  onDiscard,
  onApprove,
}) {
  const { issues, triageStatus } = validation;
  const isBlocked = triageStatus === 'blocked';
  const hasMathError = issues.some(
    (i) =>
      i.severity === 'error' &&
      (i.field.startsWith('lineItems') || i.field === 'subtotal' || i.field === 'total')
  );

  const updateField = (field, value) => {
    const nextUncertain = Array.isArray(draft.uncertainFields)
      ? draft.uncertainFields.filter((f) => f !== field)
      : [];
    onChangeDraft({
      ...draft,
      [field]: value,
      uncertainFields: nextUncertain,
    });
  };

  const updateLineItem = (index, key, value) => {
    const nextItems = draft.lineItems.map((item, i) =>
      i === index ? { ...item, [key]: value } : item
    );
    const nextUncertain = Array.isArray(draft.uncertainFields)
      ? draft.uncertainFields.filter((f) => f !== 'lineItems')
      : [];
    onChangeDraft({
      ...draft,
      lineItems: nextItems,
      uncertainFields: nextUncertain,
    });
  };

  const addLineItem = () => {
    onChangeDraft({
      ...draft,
      lineItems: [
        ...(draft.lineItems || []),
        { description: '', quantity: 1, unitPrice: 0, lineTotal: 0 },
      ],
    });
  };

  const removeLineItem = (index) => {
    onChangeDraft({
      ...draft,
      lineItems: draft.lineItems.filter((_, i) => i !== index),
    });
  };

  const handleRecalculateMath = () => {
    const updatedLines = (draft.lineItems || []).map((item) => {
      const qty = Number(item.quantity);
      const price = Number(item.unitPrice);
      if (!Number.isNaN(qty) && !Number.isNaN(price)) {
        return { ...item, lineTotal: round2(qty * price) };
      }
      return item;
    });
    const nextSubtotal =
      updatedLines.length > 0
        ? round2(updatedLines.reduce((acc, item) => acc + (Number(item.lineTotal) || 0), 0))
        : Number(draft.subtotal) || 0;
    const taxNum = Number(draft.tax) || 0;
    const nextTotal = round2(nextSubtotal + taxNum);

    onChangeDraft({
      ...draft,
      lineItems: updatedLines,
      subtotal: nextSubtotal,
      total: nextTotal,
      uncertainFields: (draft.uncertainFields || []).filter(
        (f) => !['lineItems', 'subtotal', 'total'].includes(f)
      ),
    });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onApprove();
      }}
      className="bg-white rounded-2xl border border-orange-200/80 shadow-[0_4px_20px_-4px_rgba(249,115,22,0.08)] overflow-hidden flex flex-col"
    >
      {/* Top Hero Header */}
      <div className="px-6 py-4 bg-gradient-to-r from-orange-50/90 via-amber-50/40 to-white border-b border-orange-100 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-sm  font-semibold tracking-tight text-slate-900 truncate">
              {draft.vendor?.trim() || 'Extracted Invoice Details'}
            </h2>
            <TriageBadge status={triageStatus} size="sm" />
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono font-medium text-slate-700">
              {draft.invoiceNumber?.trim() ? `#${draft.invoiceNumber}` : 'No invoice #'}
            </span>
            {draft.invoiceDate && (
              <>
                <span className="text-orange-300">•</span>
                <span className="font-mono">{draft.invoiceDate}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetDraft}
            disabled={isSaving || isExtracting}
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-orange-200 bg-white text-xs font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700 disabled:opacity-50 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Changes
          </button>
          <button
            type="button"
            onClick={onDiscard}
            disabled={isSaving || isExtracting}
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-orange-200 bg-white text-xs font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700 disabled:opacity-50 transition"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Another
          </button>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Verification Callout */}
        <IssuesPanel
          issues={issues}
          triageStatus={triageStatus}
          aiUnavailable={aiUnavailable}
          aiMessage={aiMessage}
          onRetryAi={onRetryAi}
          isExtracting={isExtracting}
        />

        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
          >
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        {/* Section 1: Invoice Information */}
        <div className="space-y-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-orange-700/80">
            Invoice Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-6 gap-3.5">
            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Vendor Name
              </label>
              <input
                type="text"
                value={draft.vendor ?? ''}
                onChange={(e) => updateField('vendor', e.target.value)}
                placeholder="Supplier name"
                className={`w-full rounded-lg border px-2 py-1 text-sm text-slate-900 focus:outline-none focus:ring-2 transition ${fieldClass(
                  getFieldSeverity(issues, 'vendor')
                )}`}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Currency
              </label>
              <input
                type="text"
                maxLength={5}
                value={draft.currency ?? 'USD'}
                onChange={(e) => updateField('currency', e.target.value.toUpperCase())}
                placeholder="USD"
                className="w-full rounded-lg border border-orange-200/80 bg-white px-2 py-1 text-sm font-mono uppercase text-slate-900 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100 transition"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Invoice Number
              </label>
              <input
                type="text"
                value={draft.invoiceNumber ?? ''}
                onChange={(e) => updateField('invoiceNumber', e.target.value)}
                placeholder="INV-0001"
                className={`w-full rounded-lg border px-2 py-1 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 transition ${fieldClass(
                  getFieldSeverity(issues, 'invoiceNumber')
                )}`}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Invoice Date
              </label>
              <input
                type="text"
                value={draft.invoiceDate ?? ''}
                onChange={(e) => updateField('invoiceDate', e.target.value)}
                placeholder="YYYY-MM-DD"
                className={`w-full rounded-lg border px-2 py-1 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 transition ${fieldClass(
                  getFieldSeverity(issues, 'invoiceDate')
                )}`}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Due Date
              </label>
              <input
                type="text"
                value={draft.dueDate ?? ''}
                onChange={(e) => updateField('dueDate', e.target.value)}
                placeholder="YYYY-MM-DD"
                className={`w-full rounded-lg border px-2 py-1 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 transition ${fieldClass(
                  getFieldSeverity(issues, 'dueDate')
                )}`}
              />
            </div>
          </div>
        </div>

        {/* Section 2: Line Items */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-orange-700/80">
              Line Items ({draft.lineItems?.length || 0})
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRecalculateMath}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  hasMathError
                    ? 'bg-orange-500 text-white hover:bg-orange-600 shadow-sm'
                    : 'border border-orange-200 bg-orange-50/60 text-orange-800 hover:bg-orange-100/80'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                Auto-Calculate Totals
              </button>
              <button
                type="button"
                onClick={addLineItem}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-orange-200 bg-white text-xs font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Line Item
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-orange-200/80 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="bg-orange-50/60 border-b border-orange-100 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-3.5">Description</th>
                  <th className="py-2.5 px-2 w-20 text-right">Qty</th>
                  <th className="py-2.5 px-2 w-24 text-right">Unit Price</th>
                  <th className="py-2.5 px-2 w-28 text-right">Line Total</th>
                  <th className="py-2.5 px-2 w-9" />
                </tr>
              </thead>
              <tbody className="divide-y divide-orange-100/70 text-xs">
                {(!draft.lineItems || draft.lineItems.length === 0) && (
                  <tr>
                    <td colSpan={5} className="py-6 px-3 text-center text-slate-400">
                      No line items extracted. Click &ldquo;Add Line Item&rdquo; to enter one.
                    </td>
                  </tr>
                )}
                {(draft.lineItems || []).map((item, idx) => {
                  const rowSeverity = getFieldSeverity(issues, `lineItems[${idx}]`);
                  return (
                    <tr
                      key={idx}
                      className={`group ${
                        rowSeverity === 'error' ? 'bg-rose-50/40' : 'hover:bg-orange-50/30'
                      }`}
                    >
                      <td className="p-1.5">
                        <input
                          type="text"
                          value={item.description ?? ''}
                          onChange={(e) => updateLineItem(idx, 'description', e.target.value)}
                          placeholder="Item description"
                          className="w-full rounded-lg border border-transparent hover:border-orange-200 focus:border-orange-400 bg-transparent focus:bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          step="any"
                          value={item.quantity ?? ''}
                          onChange={(e) =>
                            updateLineItem(
                              idx,
                              'quantity',
                              e.target.value === '' ? null : Number(e.target.value)
                            )
                          }
                          className="w-full rounded-lg border border-transparent hover:border-orange-200 focus:border-orange-400 bg-transparent focus:bg-white px-2 py-1.5 text-xs text-right tabular-nums text-slate-900 focus:outline-none"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          step="any"
                          value={item.unitPrice ?? ''}
                          onChange={(e) =>
                            updateLineItem(
                              idx,
                              'unitPrice',
                              e.target.value === '' ? null : Number(e.target.value)
                            )
                          }
                          className="w-full rounded-lg border border-transparent hover:border-orange-200 focus:border-orange-400 bg-transparent focus:bg-white px-2 py-1.5 text-xs text-right tabular-nums text-slate-900 focus:outline-none"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          step="any"
                          value={item.lineTotal ?? ''}
                          onChange={(e) =>
                            updateLineItem(
                              idx,
                              'lineTotal',
                              e.target.value === '' ? null : Number(e.target.value)
                            )
                          }
                          className={`w-full rounded-lg border px-2 py-1.5 text-xs text-right tabular-nums font-semibold focus:outline-none ${
                            rowSeverity === 'error'
                              ? 'border-rose-300 bg-rose-50 text-rose-900'
                              : 'border-transparent hover:border-orange-200 focus:border-orange-400 bg-transparent focus:bg-white text-slate-900'
                          }`}
                        />
                      </td>
                      <td className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => removeLineItem(idx)}
                          title="Remove Line Item"
                          className="p-1.5 rounded-lg text-slate-300 group-hover:text-slate-500 hover:!text-rose-600 hover:bg-rose-50 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 3: Payment Summary Card */}
        <div className="rounded-xl bg-orange-50/50 border border-orange-200/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-800">Amount Summary</p>
            <p className="text-[11px] text-slate-500">
              {hasMathError
                ? 'Totals do not reconcile — adjust numbers or click Auto-Calculate Totals.'
                : draft.total !== null && draft.total !== undefined && draft.total !== ''
                  ? 'Summary totals reconciled.'
                  : 'Enter or verify the invoice amounts.'}
            </p>
          </div>

          <div className="w-full sm:w-64 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label className="text-xs font-medium text-slate-600">Subtotal</label>
              <input
                type="number"
                step="any"
                value={draft.subtotal ?? ''}
                onChange={(e) =>
                  updateField('subtotal', e.target.value === '' ? null : Number(e.target.value))
                }
                className={`w-32 rounded-lg border px-2.5 py-1.5 text-xs tabular-nums text-right focus:outline-none focus:ring-2 transition ${fieldClass(
                  getFieldSeverity(issues, 'subtotal')
                )}`}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="text-xs font-medium text-slate-600">Tax</label>
              <input
                type="number"
                step="any"
                value={draft.tax ?? 0}
                onChange={(e) =>
                  updateField('tax', e.target.value === '' ? 0 : Number(e.target.value))
                }
                className={`w-32 rounded-lg border px-2.5 py-1.5 text-xs tabular-nums text-right focus:outline-none focus:ring-2 transition ${fieldClass(
                  getFieldSeverity(issues, 'tax')
                )}`}
              />
            </div>

            <div className="pt-2 border-t border-orange-200/70 flex items-center justify-between gap-3">
              <label className="text-xs font-bold text-slate-900">Grand Total</label>
              <input
                type="number"
                step="any"
                value={draft.total ?? ''}
                onChange={(e) =>
                  updateField('total', e.target.value === '' ? null : Number(e.target.value))
                }
                className={`w-32 rounded-lg border px-2.5 py-1.5 text-sm font-bold tabular-nums text-right focus:outline-none focus:ring-2 transition ${fieldClass(
                  getFieldSeverity(issues, 'total')
                )}`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Primary CTA */}
      <div className="px-6 py-4 bg-orange-50/40 border-t border-orange-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          Total Payable:{' '}
          <span className="text-base font-bold text-slate-900 tabular-nums ml-1">
            {formatCurrency(draft.total, draft.currency)}
          </span>
        </div>

        <button
          type="submit"
          disabled={isSaving || isExtracting || isBlocked}
          className={`inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
            isBlocked
              ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
              : 'bg-orange-500 text-white hover:bg-orange-600 shadow-sm shadow-orange-500/25'
          } disabled:opacity-60`}
        >
          {isSaving ? (
            <>
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              Saving Invoice…
            </>
          ) : isBlocked ? (
            <>
              <ShieldAlert className="w-3 h-3" />
              Fix Errors to Approve
            </>
          ) : (
            <>
              <Check className="w-3 h-3" />
              Approve & Save
            </>
          )}
        </button>
      </div>
    </form>
  );
}
