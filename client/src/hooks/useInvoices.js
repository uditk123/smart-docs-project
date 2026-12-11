import { useCallback, useEffect, useState } from 'react';
import { deleteInvoice as deleteInvoiceApi, getInvoices as getInvoicesApi } from '../api/invoiceApi';
import { normalizeApiError } from '../api/httpClient';

export function useInvoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchInvoices = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getInvoicesApi(signal);
      setInvoices(data);
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (!normalized.isCanceled) {
        setError(normalized.message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchInvoices(controller.signal);
    return () => controller.abort();
  }, [fetchInvoices]);

  const addSavedInvoice = useCallback((savedInvoice) => {
    setInvoices((prev) => [savedInvoice, ...prev.filter((inv) => inv._id !== savedInvoice._id)]);
  }, []);

  const removeInvoice = useCallback(async (id) => {
    setDeletingId(id);
    try {
      await deleteInvoiceApi(id);
      setInvoices((prev) => prev.filter((inv) => inv._id !== id));
      return { ok: true };
    } catch (err) {
      const normalized = normalizeApiError(err);
      return { ok: false, message: normalized.message };
    } finally {
      setDeletingId(null);
    }
  }, []);

  return {
    invoices,
    loading,
    error,
    deletingId,
    refreshInvoices: () => fetchInvoices(),
    addSavedInvoice,
    removeInvoice,
  };
}
