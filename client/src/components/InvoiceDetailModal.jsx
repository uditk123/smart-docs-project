import { useEffect } from 'react';
import { FileText, X } from 'lucide-react';
import TriageBadge from './TriageBadge';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function InvoiceDetailModal({ invoice, onClose }) {
  useEffect(() => {
    if (!invoice) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [invoice, onClose]);

  if (!invoice) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-modal-title"
    >
      <div
        className="bg-white rounded-2xl border border-orange-200/80 shadow-xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-orange-50/40 border-b border-orange-100 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 id="invoice-modal-title" className="text-base font-bold text-slate-900 truncate">
                {invoice.vendor}
              </h3>
              <TriageBadge status={invoice.triageStatus} size="sm" />
            </div>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              Invoice #{invoice.invoiceNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-orange-100/60 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Key Dates & Total */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-orange-50/40 border border-orange-100 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">Invoice Date</p>
              <p className="text-sm font-mono font-semibold text-slate-900 mt-0.5">
                {invoice.invoiceDate || '—'}
              </p>
            </div>
            <div className="rounded-xl bg-orange-50/40 border border-orange-100 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">Due Date</p>
              <p className="text-sm font-mono font-semibold text-slate-900 mt-0.5">
                {invoice.dueDate || '—'}
              </p>
            </div>
            <div className="rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white p-3.5 shadow-sm">
              <p className="text-[11px] text-orange-100 font-medium">Total Payable</p>
              <p className="text-lg font-bold tabular-nums mt-0.5">
                {formatCurrency(invoice.total, invoice.currency)}
              </p>
            </div>
          </div>

          {/* Line Items */}
          <div className="rounded-xl border border-orange-200/70 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-orange-50/60 border-b border-orange-100 text-slate-600 font-semibold">
                  <th className="py-2.5 px-3.5">Description</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Unit Price</th>
                  <th className="py-2.5 px-3.5 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-orange-100/70">
                {(!invoice.lineItems || invoice.lineItems.length === 0) && (
                  <tr>
                    <td colSpan={4} className="py-5 px-3 text-center text-slate-400">
                      No line items recorded
                    </td>
                  </tr>
                )}
                {(invoice.lineItems || []).map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-3.5 text-slate-900">{item.description || '—'}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-600">
                      {item.quantity ?? 0}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-600">
                      {formatCurrency(item.unitPrice, invoice.currency)}
                    </td>
                    <td className="py-2.5 px-3.5 text-right tabular-nums font-medium text-slate-900">
                      {formatCurrency(item.lineTotal, invoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-orange-50/40 border-t border-orange-100 tabular-nums text-xs">
                <tr>
                  <td colSpan={3} className="py-2 px-3 text-right text-slate-500">
                    Subtotal
                  </td>
                  <td className="py-2 px-3.5 text-right text-slate-800">
                    {formatCurrency(invoice.subtotal, invoice.currency)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={3} className="py-1.5 px-3 text-right text-slate-500">
                    Tax
                  </td>
                  <td className="py-1.5 px-3.5 text-right text-slate-800">
                    {formatCurrency(invoice.tax, invoice.currency)}
                  </td>
                </tr>
                <tr className="font-bold">
                  <td colSpan={3} className="py-2.5 px-3 text-right text-slate-900">
                    Grand Total
                  </td>
                  <td className="py-2.5 px-3.5 text-right text-orange-700">
                    {formatCurrency(invoice.total, invoice.currency)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Review Notes */}
          {Array.isArray(invoice.issues) && invoice.issues.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-500">Review Notes</p>
              {invoice.issues.map((issue, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900"
                >
                  {issue.message}
                </div>
              ))}
            </div>
          )}

          {/* Footer */}
          <div className="pt-3 border-t border-orange-100 flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5 truncate">
              <FileText className="w-3.5 h-3.5 shrink-0 text-orange-400" />
              {invoice.fileName || 'Manual entry'}
            </span>
            <span>Saved {formatDateTime(invoice.createdAt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
