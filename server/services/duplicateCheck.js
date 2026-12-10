import mongoose from 'mongoose';
import Invoice from '../models/Invoice.js';

// Escape special regex characters so vendor/invoice names like "A&B Co." match safely
const exactCaseInsensitive = (value) => {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}$`, 'i');
};

/**
 * Code-level duplicate check against MongoDB.
 * Matches previously saved invoices by:
 * 1. Exact file SHA-256 hash
 * 2. Case-insensitive vendor + invoiceNumber
 */
export async function checkDuplicates({ fileHash, vendor, invoiceNumber }) {
  const duplicateIssues = [];

  // Skip DB query gracefully if MongoDB is not connected
  if (mongoose.connection.readyState !== 1) {
    return duplicateIssues;
  }

  // 1. Exact file re-upload check
  if (fileHash) {
    const exactFile = await Invoice.findOne({ fileHash }).lean();
    if (exactFile) {
      duplicateIssues.push({
        field: 'file',
        severity: 'error',
        message: `Duplicate file detected: identical document already saved as ${exactFile.vendor} (#${exactFile.invoiceNumber}).`,
      });
      return duplicateIssues;
    }
  }

  const cleanVendor = vendor ? String(vendor).trim() : '';
  const cleanInvNum = invoiceNumber ? String(invoiceNumber).trim() : '';

  // 2. Case-insensitive vendor + invoice number check
  if (cleanVendor && cleanInvNum) {
    const sameInvoice = await Invoice.findOne({
      vendor: exactCaseInsensitive(cleanVendor),
      invoiceNumber: exactCaseInsensitive(cleanInvNum),
    }).lean();

    if (sameInvoice) {
      duplicateIssues.push({
        field: 'invoiceNumber',
        severity: 'error',
        message: `Duplicate invoice: ${sameInvoice.vendor} invoice #${sameInvoice.invoiceNumber} is already in the system.`,
      });
    }
  }

  return duplicateIssues;
}
