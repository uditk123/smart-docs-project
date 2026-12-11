import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Invoice from '../models/Invoice.js';
import { extractInvoiceWithAI } from '../services/aiExtractor.js';
import { checkDuplicates } from '../services/duplicateCheck.js';
import { validateInvoice } from '../services/validator.js';

/**
 * @route   POST /api/extract
 * @desc    Reads an uploaded invoice (PDF or image), extracts structured fields via AI,
 *          and runs duplicate + math/date validation before returning a preview to the clerk.
 *          If the AI service is temporarily unavailable/busy, returns a safe fallback message
 *          so the clerk can retry or enter fields manually instead of hitting a 500 error.
 * @access  Public (single-file multipart/form-data under field name "invoice")
 * @returns {200} Extracted fields (or manual-entry fallback with message), issues[], triageStatus
 *          {400} Missing or invalid file
 */
export async function extractInvoice(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please attach an invoice file.' });
    }

    // Generate SHA-256 hash of file bytes to detect exact re-uploads
    const fileHash = crypto.createHash('sha256').update(req.file.buffer).digest('hex');

    let extracted;
    let aiUnavailable = false;
    let aiMessage = null;

    // Step 1: Try AI extraction; if Gemini is busy/down, fall back gracefully with a message
    try {
      extracted = await extractInvoiceWithAI(req.file.buffer, req.file.mimetype);
    } catch (aiError) {
      aiUnavailable = true;
      aiMessage =
        aiError.message ||
        'AI extraction service is currently busy. Please try again in a moment, or enter the fields manually.';
      extracted = {
        vendor: '',
        invoiceNumber: '',
        invoiceDate: '',
        dueDate: '',
        currency: 'USD',
        lineItems: [],
        subtotal: null,
        tax: 0,
        total: null,
        uncertainFields: [],
      };
    }

    // Step 2: Check MongoDB for identical file or same vendor + invoiceNumber
    const duplicateIssues = await checkDuplicates({
      fileHash,
      vendor: extracted.vendor,
      invoiceNumber: extracted.invoiceNumber,
    });

    // If AI couldn't read the file, still return fileHash, duplicate check, and manual-entry template
    if (aiUnavailable) {
      const hasDuplicateError = duplicateIssues.some((i) => i.severity === 'error');
      return res.status(200).json({
        fileName: req.file.originalname,
        fileHash,
        aiUnavailable: true,
        message: aiMessage,
        ...extracted,
        issues: [
          ...duplicateIssues,
          { field: 'ai', severity: 'warning', message: aiMessage },
        ],
        triageStatus: hasDuplicateError ? 'blocked' : 'needs_review',
      });
    }

    // Step 3: Run deterministic math, date, and required-field checks
    const { issues, triageStatus } = validateInvoice(extracted, duplicateIssues);

    return res.status(200).json({
      fileName: req.file.originalname,
      fileHash,
      aiUnavailable: false,
      ...extracted,
      issues,
      triageStatus,
    });
  } catch (error) {
    console.error('Extract controller error:', error.message);
    return res.status(503).json({
      message: 'Unable to process the invoice right now. Please try again in a moment.',
    });
  }
}

/**
 * @route   POST /api/invoices
 * @desc    Approves and saves a clerk-reviewed invoice to MongoDB.
 *          Re-runs validation & duplicate checks on the edited values so bad math
 *          or duplicate invoices cannot be approved accidentally.
 * @body    {Object} Reviewed invoice fields (vendor, invoiceNumber, dates, lineItems, totals, fileHash)
 * @returns {201} Saved MongoDB Invoice document
 *          {400} Blocking validation/math errors
 *          {409} Duplicate invoice conflict
 *          {503} Database disconnected
 */
export async function approveInvoice(req, res) {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: 'Database is not connected. Check MONGODB_URI in server/.env.',
      });
    }

    const payload = {
      vendor: req.body.vendor ?? '',
      invoiceNumber: req.body.invoiceNumber ?? '',
      invoiceDate: req.body.invoiceDate ?? '',
      dueDate: req.body.dueDate ?? '',
      currency: req.body.currency || 'USD',
      lineItems: Array.isArray(req.body.lineItems) ? req.body.lineItems : [],
      subtotal: req.body.subtotal ?? null,
      tax: req.body.tax ?? 0,
      total: req.body.total,
      fileName: req.body.fileName ?? '',
      fileHash: req.body.fileHash ?? '',
      uncertainFields: Array.isArray(req.body.uncertainFields) ? req.body.uncertainFields : [],
    };

    // Re-check duplicates using the clerk's final vendor & invoiceNumber
    const duplicateIssues = await checkDuplicates({
      fileHash: payload.fileHash,
      vendor: payload.vendor,
      invoiceNumber: payload.invoiceNumber,
    });

    // Re-run deterministic checks on the edited numbers
    const { issues, triageStatus } = validateInvoice(payload, duplicateIssues);

    // Block saving if there are errors (e.g., duplicate invoice or math mismatch)
    if (triageStatus === 'blocked') {
      const isDuplicate = duplicateIssues.some((i) => i.severity === 'error');
      return res.status(isDuplicate ? 409 : 400).json({
        message: isDuplicate
          ? 'Duplicate invoice blocked to prevent double payment.'
          : 'Invoice has blocking validation errors. Please fix highlighted fields before approving.',
        issues,
        triageStatus,
      });
    }

    const saved = await Invoice.create({
      vendor: payload.vendor,
      invoiceNumber: payload.invoiceNumber,
      invoiceDate: payload.invoiceDate,
      dueDate: payload.dueDate,
      currency: payload.currency,
      lineItems: payload.lineItems,
      subtotal: payload.subtotal,
      tax: payload.tax,
      total: payload.total,
      fileName: payload.fileName,
      fileHash: payload.fileHash,
      issues,
      triageStatus,
    });

    return res.status(201).json(saved);
  } catch (error) {
    console.error('Approve invoice error:', error.message);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    return res.status(503).json({
      message: 'Could not save the invoice right now. Please try again.',
    });
  }
}

/**
 * @route   GET /api/invoices
 * @desc    Fetches all approved/saved invoices from MongoDB, newest first.
 *          Used to display the invoice ledger and audit history in the UI.
 * @returns {200} Array of Invoice documents
 *          {503} Database disconnected
 */
export async function getInvoices(_req, res) {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: 'Database is not connected. Check MONGODB_URI in server/.env.',
      });
    }

    const invoices = await Invoice.find().sort({ createdAt: -1 }).lean();
    return res.status(200).json(invoices);
  } catch (error) {
    console.error('Get invoices error:', error.message);
    return res.status(503).json({
      message: 'Could not load saved invoices right now. Please try again.',
    });
  }
}

/**
 * @route   DELETE /api/invoices/:id
 * @desc    Deletes a saved invoice from MongoDB by its ObjectId.
 *          Helpful for removing test records during local verification or demos.
 * @param   {string} id - MongoDB ObjectId of the invoice
 * @returns {200} { deleted: true, id }
 *          {400} Invalid ObjectId format
 *          {404} Invoice not found
 *          {503} Database disconnected
 */
export async function deleteInvoice(req, res) {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: 'Database is not connected. Check MONGODB_URI in server/.env.',
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid invoice ID.' });
    }

    const deleted = await Invoice.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Invoice not found.' });
    }

    return res.status(200).json({ deleted: true, id: req.params.id });
  } catch (error) {
    console.error('Delete invoice error:', error.message);
    return res.status(503).json({
      message: 'Could not delete the invoice right now. Please try again.',
    });
  }
}
