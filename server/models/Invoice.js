import mongoose from 'mongoose';

// Embedded schema for each line item on the invoice (no separate _id needed)
const lineItemSchema = new mongoose.Schema(
  {
    description: { type: String, trim: true, default: '' },
    quantity: { type: Number, default: 0 },
    unitPrice: { type: Number, default: 0 },
    lineTotal: { type: Number, default: 0 },
  },
  { _id: false }
);

// Embedded schema for validation warnings / errors shown to the clerk
const issueSchema = new mongoose.Schema(
  {
    field: { type: String, required: true },
    severity: { type: String, enum: ['warning', 'error'], required: true },
    message: { type: String, required: true },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    // 1. Core invoice fields extracted by AI & reviewed by the clerk
    vendor: { type: String, required: true, trim: true },
    invoiceNumber: { type: String, required: true, trim: true },
    invoiceDate: { type: String, required: true, trim: true },
    dueDate: { type: String, trim: true, default: '' },
    currency: { type: String, trim: true, uppercase: true, default: 'USD' },
    lineItems: { type: [lineItemSchema], default: [] },
    subtotal: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    total: { type: Number, required: true },
    // 2 . Duplicacy check through filename & filehash
    fileName: { type: String, trim: true, default: '' },
    fileHash: { type: String, default: '' },

    // 3. Trust & triage metadata (only valid/approved invoices are stored here)
    issues: { type: [issueSchema], default: [] },
    triageStatus: {
      type: String,
      enum: ['safe_to_approve', 'needs_review'],
      default: 'needs_review',
    },
  },
  { timestamps: true }
);

const Invoice = mongoose.model('Invoice', invoiceSchema);

export default Invoice;
