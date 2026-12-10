import express from 'express';
import {
  approveInvoice,
  deleteInvoice,
  extractInvoice,
  getInvoices,
} from '../controllers/invoiceController.js';

import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

/**
 * @route   POST /api/extract
 * @desc    Upload an invoice file (PDF, PNG, JPG, WebP), extract fields via Gemini AI,
 *          and run duplicate + deterministic math/date checks (does not save to DB yet).
 * @access  Public
 * @request multipart/form-data { invoice: File } (max 5 MB)
 * @returns {200} { fileName, fileHash, vendor, invoiceNumber, invoiceDate, dueDate, currency, lineItems, subtotal, tax, total, uncertainFields, issues, triageStatus }
 * @returns {400} Missing file, unsupported file type, or file > 5 MB
 */
router.post('/extract', upload.single('invoice'), extractInvoice);

/**
 * @route   POST /api/invoices
 * @desc    Approve and save a clerk-reviewed invoice to MongoDB after re-validating
 *          math, required fields, and duplicates on the final submitted values.
 * @access  Public
 * @request application/json { vendor, invoiceNumber, invoiceDate, dueDate, currency, lineItems, subtotal, tax, total, fileName, fileHash, uncertainFields }
 * @returns {201} Saved MongoDB Invoice document
 * @returns {400} Blocking validation or math errors
 * @returns {409} Duplicate invoice blocked to prevent double payment
 * @returns {503} Database disconnected
 */
router.post('/invoices', approveInvoice);

/**
 * @route   GET /api/invoices
 * @desc    Retrieve all approved invoices stored in MongoDB, sorted newest first.
 * @access  Public
 * @returns {200} Array of Invoice documents
 * @returns {503} Database disconnected
 */
router.get('/invoices', getInvoices);

/**
 * @route   DELETE /api/invoices/:id
 * @desc    Delete a saved invoice from MongoDB by its ObjectId (useful for demo/test cleanup).
 * @access  Public
 * @param   {string} id - MongoDB ObjectId of the invoice
 * @returns {200} { deleted: true, id }
 * @returns {400} Invalid ObjectId format
 * @returns {404} Invoice not found
 * @returns {503} Database disconnected
 */
router.delete('/invoices/:id', deleteInvoice);

export default router;
