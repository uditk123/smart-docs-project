# Verification Log

Testing protocol and results across **5+ realistic test invoices** (including messy scans, edge cases, and intentional anomalies) to verify extraction accuracy, deterministic validation rules, duplicate detection, and triage UX.

---

## Test Suite Overview

| ID | Sample Name | Type / Messiness | Expected Triage Status | What It Tests |
|----|-------------|------------------|------------------------|---------------|
| `INV-01` | Clean Digital Service Invoice | Native text PDF | **Safe to Approve** (Green) | Baseline extraction, line items, subtotal + tax = total |
| `INV-02` | Skewed / Low-Res Scanned Receipt | Rotated/noisy scan image (JPG/PNG) | **Needs Human Review** (Amber) | OCR resilience on poor scan quality & low-confidence flagging |
| `INV-03` | Broken Math Supplier Invoice | PDF where line items don't sum to grand total | **Blocked / Needs Review** (Red) | Deterministic math verification catching arithmetic errors |
| `INV-04` | Missing Invoice Number / Ambiguous Date | Messy PDF missing invoice # and `04/05/2026` date | **Needs Human Review** (Amber/Red) | Missing required field & date ambiguity detection |
| `INV-05` | Duplicate Submission | Re-upload (or slightly renamed scan) of `INV-01` | **Duplicate Alert** (Red) | Duplicate detection preventing double payment |
| `INV-06` | Multi-Line Discount & Tax-Exempt Mix | Multi-item PDF with shipping, discount, mixed tax | **Safe to Approve** or **Review** | Complex total reconciliation (`subtotal - discount + tax + shipping`) |

---

## Detailed Test Results

> _To be populated after running each test invoice through the implemented tool._

### `INV-01`: Clean Digital Service Invoice
- **File:** `samples/invoices/01_clean_digital.pdf`
- **What the AI extracted:** _Pending run_
- **What the tool got wrong (if anything):** _Pending run_
- **Deterministic checks triggered:** _Pending run_
- **How I checked it:** _Compared extracted JSON field-by-field against source PDF + verified automated unit/integration test._

### `INV-02`: Skewed / Low-Res Scanned Invoice
- **File:** `samples/invoices/02_messy_scan.png`
- **What the AI extracted:** _Pending run_
- **What the tool got wrong:** _Pending run_
- **Deterministic checks triggered:** _Pending run_
- **How I checked it:** _Pending run_

### `INV-03`: Broken Math Invoice
- **File:** `samples/invoices/03_math_mismatch.pdf`
- **What the AI extracted:** _Pending run_
- **What the tool got wrong:** _Pending run_
- **Deterministic checks triggered:** _Pending run_
- **How I checked it:** _Pending run_

### `INV-04`: Missing Required Field / Ambiguous Format
- **File:** `samples/invoices/04_missing_fields.pdf`
- **What the AI extracted:** _Pending run_
- **What the tool got wrong:** _Pending run_
- **Deterministic checks triggered:** _Pending run_
- **How I checked it:** _Pending run_

### `INV-05`: Duplicate Invoice Detection
- **File:** `samples/invoices/05_duplicate_of_01.pdf`
- **What the AI extracted:** _Pending run_
- **What the tool got wrong:** _Pending run_
- **Deterministic checks triggered:** _Pending run_
- **How I checked it:** _Pending run_

---

## Automated Checks Run
- Unit tests for deterministic math, date, required-field, and duplicate-detection rules (`npm test`).
- End-to-end verification against all sample invoices in `samples/invoices/`.
