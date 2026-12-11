import { httpClient } from './httpClient';

/**
 * Uploads an invoice file (PDF, PNG, JPG, WebP) for Gemini AI extraction
 * plus server-side duplicate & deterministic math/date preview.
 * Does NOT save to MongoDB.
 * POST /api/extract
 */
export async function extractInvoice(file, { signal } = {}) {
  const formData = new FormData();
  formData.append('invoice', file);

  const { data } = await httpClient.post('/api/extract', formData, {
    signal,
    timeout: 60000,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return data;
}

/**
 * Submits clerk-reviewed invoice data to MongoDB after authoritative
 * server-side re-validation and duplicate checks.
 * POST /api/invoices
 */
export async function approveInvoice(payload, signal) {
  const { data } = await httpClient.post('/api/invoices', payload, { signal });
  return data;
}

/**
 * Fetches all saved/approved invoices sorted newest first.
 * GET /api/invoices
 */
export async function getInvoices(signal) {
  const { data } = await httpClient.get('/api/invoices', { signal });
  return Array.isArray(data) ? data : [];
}

/**
 * Deletes a saved invoice by MongoDB _id.
 * DELETE /api/invoices/:id
 */
export async function deleteInvoice(id, signal) {
  const { data } = await httpClient.delete(`/api/invoices/${encodeURIComponent(id)}`, { signal });
  return data;
}
