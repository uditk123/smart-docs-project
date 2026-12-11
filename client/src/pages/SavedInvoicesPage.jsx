import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import TriageBadge from '../components/TriageBadge';
import InvoiceDetailModal from '../components/InvoiceDetailModal';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function SavedInvoicesPage({
  invoices,
  loading,
  error,
  deletingId,
  onRefresh,
  onDelete,
}) {
  const location = useLocation();
  const navigate = useNavigate();

  const [approvedBanner, setApprovedBanner] = useState(
    () => location.state?.approvedInvoice || null
  );
  const [statusFilter, setStatusFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  useEffect(() => {
    if (location.state?.approvedInvoice) {
      setApprovedBanner(location.state.approvedInvoice);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const filteredInvoices = useMemo(() => {
    if (statusFilter === 'all') return invoices;
    return invoices.filter((inv) => inv.triageStatus === statusFilter);
  }, [invoices, statusFilter]);

  const handleConfirmDelete = async (id) => {
    setDeleteError(null);
    const res = await onDelete(id);
    setConfirmDeleteId(null);
    if (!res.ok) {
      setDeleteError(res.message);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Saved Invoices</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Approved supplier invoices stored in the payment ledger
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          New Invoice
        </Link>
      </div>

      {approvedBanner && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs text-emerald-950">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">
              Approved and saved <strong className="font-semibold">{approvedBanner.vendor}</strong>{' '}
              <span className="font-mono text-emerald-800">#{approvedBanner.invoiceNumber}</span>.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setApprovedBanner(null)}
            aria-label="Dismiss banner"
            className="p-1 rounded-md text-emerald-700 hover:bg-emerald-100 transition shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {deleteError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800"
        >
          <span>{deleteError}</span>
          <button
            type="button"
            onClick={() => setDeleteError(null)}
            className="font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Table Card */}
      <div className="bg-white rounded-2xl border border-orange-200/80 shadow-[0_2px_12px_-2px_rgba(249,115,22,0.06)] overflow-hidden">
        {/* Status Filter Bar */}
        <div className="px-5 py-3 bg-orange-50/35 border-b border-orange-100 flex items-center justify-between gap-3">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-white border border-orange-200/70">
            {[
              { id: 'all', label: `All (${invoices.length})` },
              {
                id: 'safe_to_approve',
                label: `Safe to Approve (${
                  invoices.filter((i) => i.triageStatus === 'safe_to_approve').length
                })`,
              },
              {
                id: 'needs_review',
                label: `Needs Review (${
                  invoices.filter((i) => i.triageStatus === 'needs_review').length
                })`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                  statusFilter === tab.id
                    ? 'bg-orange-50 text-orange-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="p-8 text-center">
            <div className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
              <button
                type="button"
                onClick={onRefresh}
                className="ml-1 underline font-semibold hover:text-rose-950"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && invoices.length === 0 && !error && (
          <div className="p-5 space-y-2.5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-11 rounded-lg bg-orange-50 animate-pulse" />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredInvoices.length === 0 && (
          <div className="py-14 px-6 text-center">
            <p className="text-sm font-medium text-slate-700">
              {invoices.length === 0 ? 'No saved invoices yet' : 'No invoices in this status'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {invoices.length === 0
                ? 'Upload and approve an invoice to see it here.'
                : 'Try switching the status filter above.'}
            </p>
          </div>
        )}

        {/* Clean Single-Line Table */}
        {filteredInvoices.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-orange-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-slate-50/40">
                  <th className="py-3 px-5">Vendor</th>
                  <th className="py-3 px-4 whitespace-nowrap">Invoice #</th>
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Amount</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 whitespace-nowrap">Saved On</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-orange-100/70 text-xs">
                {filteredInvoices.map((inv) => {
                  const isConfirming = confirmDeleteId === inv._id;
                  const isDeleting = deletingId === inv._id;
                  return (
                    <tr
                      key={inv._id}
                      onClick={() => !isConfirming && setSelectedInvoice(inv)}
                      className="hover:bg-orange-50/35 transition cursor-pointer"
                    >
                      <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">
                        {inv.vendor}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {inv.invoiceDate}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(inv.total, inv.currency)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <TriageBadge status={inv.triageStatus} size="sm" />
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {formatDateTime(inv.createdAt)}
                      </td>
                      <td
                        className="py-3.5 px-5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(inv)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-orange-200 bg-white text-[11px] font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700 transition"
                          >
                            <Eye className="w-3 h-3" />
                            View
                          </button>

                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleConfirmDelete(inv._id)}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-medium hover:bg-rose-700 disabled:opacity-50 transition"
                              >
                                {isDeleting ? 'Deleting…' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg text-[11px] text-slate-600 hover:bg-slate-100 transition"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(inv._id)}
                              title="Delete Invoice"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <InvoiceDetailModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </div>
  );
}
