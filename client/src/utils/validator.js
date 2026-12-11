const TOLERANCE = 0.02;

function isValidIsoDate(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function round2(num) {
  return Math.round((Number(num) || 0) * 100) / 100;
}

/**
 * Deterministic client-side validation mirror of server/services/validator.js.
 * Gives instant visual feedback while the clerk edits fields before clicking Approve.
 * The backend remains authoritative on POST /api/invoices.
 */
export function validateInvoiceDraft(data, persistentIssues = []) {
  const issues = [...persistentIssues];

  if (!data.vendor || !String(data.vendor).trim()) {
    issues.push({
      field: 'vendor',
      severity: 'error',
      message: 'Vendor name is missing.',
    });
  }

  if (!data.invoiceNumber || !String(data.invoiceNumber).trim()) {
    issues.push({
      field: 'invoiceNumber',
      severity: 'error',
      message: 'Invoice number is missing.',
    });
  }

  if (!data.invoiceDate || !String(data.invoiceDate).trim()) {
    issues.push({
      field: 'invoiceDate',
      severity: 'error',
      message: 'Invoice date is missing.',
    });
  } else if (!isValidIsoDate(data.invoiceDate)) {
    issues.push({
      field: 'invoiceDate',
      severity: 'warning',
      message: `Invoice date "${data.invoiceDate}" is ambiguous or not in YYYY-MM-DD format.`,
    });
  }

  if (data.dueDate && String(data.dueDate).trim()) {
    if (!isValidIsoDate(data.dueDate)) {
      issues.push({
        field: 'dueDate',
        severity: 'warning',
        message: `Due date "${data.dueDate}" is ambiguous or not in YYYY-MM-DD format.`,
      });
    } else if (isValidIsoDate(data.invoiceDate) && data.dueDate < data.invoiceDate) {
      issues.push({
        field: 'dueDate',
        severity: 'warning',
        message: `Due date (${data.dueDate}) is earlier than invoice date (${data.invoiceDate}).`,
      });
    }
  }

  const totalNum = Number(data.total);
  if (data.total === null || data.total === undefined || data.total === '' || Number.isNaN(totalNum)) {
    issues.push({
      field: 'total',
      severity: 'error',
      message: 'Invoice total is missing or unreadable.',
    });
  } else if (totalNum <= 0) {
    issues.push({
      field: 'total',
      severity: 'warning',
      message: `Total amount (${totalNum}) is zero or negative — check if this is a credit note.`,
    });
  }

  const lineItems = Array.isArray(data.lineItems) ? data.lineItems : [];
  if (lineItems.length === 0) {
    issues.push({
      field: 'lineItems',
      severity: 'warning',
      message: 'No line items were extracted — verify against the original invoice.',
    });
  } else {
    lineItems.forEach((item, index) => {
      const qty = Number(item.quantity);
      const price = Number(item.unitPrice);
      const lineTotal = Number(item.lineTotal);

      if (
        item.quantity !== null &&
        item.quantity !== '' &&
        item.unitPrice !== null &&
        item.unitPrice !== '' &&
        item.lineTotal !== null &&
        item.lineTotal !== '' &&
        !Number.isNaN(qty) &&
        !Number.isNaN(price) &&
        !Number.isNaN(lineTotal)
      ) {
        const expected = round2(qty * price);
        if (Math.abs(expected - lineTotal) > TOLERANCE) {
          issues.push({
            field: `lineItems[${index}]`,
            severity: 'error',
            message: `Line ${index + 1} math mismatch: ${qty} × ${price} = ${expected}, but line total says ${lineTotal}.`,
          });
        }
      }
    });

    if (
      data.subtotal !== null &&
      data.subtotal !== undefined &&
      data.subtotal !== '' &&
      !Number.isNaN(Number(data.subtotal))
    ) {
      const linesSum = round2(
        lineItems.reduce((sum, item) => sum + (Number(item.lineTotal) || 0), 0)
      );
      const subtotalNum = Number(data.subtotal);
      if (Math.abs(linesSum - subtotalNum) > TOLERANCE) {
        issues.push({
          field: 'subtotal',
          severity: 'error',
          message: `Line items sum to ${linesSum}, but subtotal says ${subtotalNum}.`,
        });
      }
    }
  }

  if (
    data.subtotal !== null &&
    data.subtotal !== undefined &&
    data.subtotal !== '' &&
    !Number.isNaN(Number(data.subtotal)) &&
    !Number.isNaN(totalNum) &&
    data.total !== null &&
    data.total !== undefined &&
    data.total !== ''
  ) {
    const subtotalNum = Number(data.subtotal);
    const taxNum = Number(data.tax) || 0;
    const expectedTotal = round2(subtotalNum + taxNum);

    if (Math.abs(expectedTotal - totalNum) > TOLERANCE) {
      issues.push({
        field: 'total',
        severity: 'error',
        message: `Subtotal (${subtotalNum}) + Tax (${taxNum}) = ${expectedTotal}, but invoice total says ${totalNum}.`,
      });
    }
  }

  const uncertainFields = Array.isArray(data.uncertainFields) ? data.uncertainFields : [];
  for (const fieldName of uncertainFields) {
    issues.push({
      field: fieldName,
      severity: 'warning',
      message: `AI flagged "${fieldName}" as blurry or ambiguous — verify against document.`,
    });
  }

  const hasError = issues.some((issue) => issue.severity === 'error');
  const hasWarning = issues.some((issue) => issue.severity === 'warning');

  const triageStatus = hasError
    ? 'blocked'
    : hasWarning
      ? 'needs_review'
      : 'safe_to_approve';

  return { issues, triageStatus };
}

/**
 * Returns highest severity ('error' | 'warning' | null) for a specific field name.
 */
export function getFieldSeverity(issues = [], fieldName) {
  let foundWarning = false;
  for (const issue of issues) {
    if (issue.field === fieldName) {
      if (issue.severity === 'error') return 'error';
      if (issue.severity === 'warning') foundWarning = true;
    }
  }
  return foundWarning ? 'warning' : null;
}

export const ALLOWED_UPLOAD_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (matches Multer limit)
