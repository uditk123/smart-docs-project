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

function round2(num) {
  return Math.round(num * 100) / 100;
}

/**
 * Runs deterministic math, completeness, date, and clarity checks on extracted invoice data.
 * Combines with any duplicate issues to compute final triageStatus.
 */
export function validateInvoice(data, duplicateIssues = []) {
  const issues = [...duplicateIssues];

  // 1. Required fields check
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

  // 2. Line-item arithmetic checks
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
        item.unitPrice !== null &&
        item.lineTotal !== null &&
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

    // Sum of line totals vs subtotal
    if (data.subtotal !== null && data.subtotal !== undefined && !Number.isNaN(Number(data.subtotal))) {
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

  // 3. Subtotal + Tax vs Total reconciliation
  if (
    data.subtotal !== null &&
    data.subtotal !== undefined &&
    !Number.isNaN(Number(data.subtotal)) &&
    !Number.isNaN(totalNum) &&
    data.total !== null &&
    data.total !== undefined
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

  // 4. AI uncertainty / scan quality flags
  const uncertainFields = Array.isArray(data.uncertainFields) ? data.uncertainFields : [];
  for (const fieldName of uncertainFields) {
    issues.push({
      field: fieldName,
      severity: 'warning',
      message: `AI flagged "${fieldName}" as blurry or ambiguous — verify against document.`,
    });
  }

  // 5. Final triage status rollup
  const hasError = issues.some((issue) => issue.severity === 'error');
  const hasWarning = issues.some((issue) => issue.severity === 'warning');

  const triageStatus = hasError
    ? 'blocked'
    : hasWarning
      ? 'needs_review'
      : 'safe_to_approve';

  return { issues, triageStatus };
}
