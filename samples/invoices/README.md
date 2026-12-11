# Sample Test Invoices, Questions & Verification Log

This folder holds the **5+ realistic test invoices** (clean digital PDFs, messy/tilted scans, math errors, missing fields, and duplicates) along with the **Questions & Assumptions** and **Verification Log** for the City Council Invoice Triage Tool.

---

## 1. Sample Test Invoices (`samples/invoices/`)

Add the following test files here to verify extraction, deterministic math checks, and duplicate prevention end-to-end via the UI (`http://localhost:5173/`):

1. `01_clean_digital.pdf` — Standard digital supplier invoice (expected: **Safe to Approve**)
2. `02_messy_scan.png` — Tilted, noisy, low-contrast scan or mobile photo (expected: **Needs Review**)
3. `03_math_mismatch.pdf` — Invoice where `quantity × unitPrice`, line sum, or `subtotal + tax` does not equal `total` beyond `±0.02` (expected: **Blocked**)
4. `04_missing_fields.pdf` — Invoice missing invoice number/vendor or containing ambiguous `04/05/2026` dates (expected: **Blocked** or **Needs Review**)
5. `05_duplicate_of_01.pdf` — Re-upload of `01_clean_digital.pdf` or same `(vendor + invoiceNumber)` (expected: **Duplicate Invoice Blocked**)
6. `06_credit_note_or_summary.pdf` — Zero/negative total (credit note) or summary-only invoice with no line items (expected: **Needs Review**)

---

## 2. Questions & Assumptions

### Question Asked
> **"Should the system automatically flag duplicate invoices based on vendor name, invoice number, and invoice amount, or should it also check for similar invoices with slightly different details?"**

### Additional Questions I Would Ask the Council
1. **Duplicate & credit note policy:** Should near-duplicates (same vendor + same total + close date, but slightly different invoice number like `INV-101` vs `INV-101-R`) be flagged as a warning for human review, and how should credit notes or split payments be distinguished?
2. **Volume & batching:** How many invoices arrive at peak times, and do clerks upload them one-by-one or in daily ZIP/folder batches?
3. **Target payment/ERP schema:** What exact columns, date format, and tax codes does the council's payment system require?
4. **Master vendor & PO matching:** Is there an approved supplier list or open Purchase Order (PO) table we should cross-check against before payment?
5. **Data privacy & audit retention:** Can supplier invoices (which may include bank details/PII) be processed via cloud AI APIs, and what audit fields must be retained?

### What I Assumed Instead (and How It's Implemented)
| Area | Assumption Made | Implementation Choice |
|---|---|---|
| **Duplicate detection** | Exact re-uploads and identical `(vendor + invoiceNumber)` must be strictly blocked to prevent double payment; near-matches/OCR typos can be corrected by a clerk when the file bytes differ. | `server/services/duplicateCheck.js` blocks on (1) exact SHA-256 `fileHash` and (2) case-insensitive exact `(vendor + invoiceNumber)`. On the UI, exact `fileHash` duplicates are strictly blocked, while `vendor + invoiceNumber` matches show `DuplicateBlockedCard` with an optional **Review & Edit Anyway** path in case an invoice digit was misread. |
| **AI vs. deterministic trust** | AI should extract printed values without silently "fixing" wrong arithmetic on an invoice. | `aiExtractor.js` preserves printed numbers and flags blurry/ambiguous fields in `uncertainFields`; `validator.js` deterministically checks `qty × unitPrice`, line sum vs `subtotal`, `subtotal + tax ≈ total` (`±0.02`), `YYYY-MM-DD` date validity, and `dueDate >= invoiceDate`. |
| **Human-in-the-loop before saving** | Unreviewed AI output must never pollute the payment ledger or trigger false duplicates. | `POST /api/extract` returns a preview only; records enter MongoDB only after clerk review via `POST /api/invoices`, which re-runs all checks on the final edited values. |
| **Graceful AI downtime** | Clerks shouldn't be blocked by temporary LLM rate limits/503 spikes. | If Gemini fails/is busy, `/api/extract` returns a safe manual-entry fallback (`aiUnavailable: true`) with `fileHash` duplicate checking still active, and the UI lets the clerk retry or enter fields manually. |

---

## 3. Verification Log (5+ Test Invoices)

> Fill in the **What the tool got wrong** and **How I checked it** notes after uploading each sample invoice through the frontend.

| ID | File | Document Type / Condition | Expected Triage Status | What It Tests |
|---|---|---|---|---|
| `INV-01` | `01_clean_digital.pdf` | Clean native digital PDF | **Safe to Approve** | Baseline AI extraction, line items, `subtotal + tax = total`, saving to MongoDB |
| `INV-02` | `02_messy_scan.png` | Tilted / noisy / low-res image scan | **Needs Review** | Vision OCR resilience, image rotation/zoom in preview, `uncertainFields` warning |
| `INV-03` | `03_math_mismatch.pdf` | PDF with broken line or total math | **Blocked** | Deterministic math check catching printed arithmetic mismatch (`> ±0.02`) |
| `INV-04` | `04_missing_fields.pdf` | Missing invoice # or ambiguous `04/05/2026` date | **Blocked / Needs Review** | Required-field check and non-ISO date ambiguity warning |
| `INV-05` | `05_duplicate_of_01.pdf` | Re-upload of `01_clean_digital.pdf` or same `vendor + invoice #` | **Duplicate Blocked** | SHA-256 `fileHash` & `vendor + invoiceNumber` duplicate guard + `DuplicateBlockedCard` |
| `INV-06` | `06_credit_note_or_summary.pdf` | Summary-only invoice or negative/zero total | **Needs Review** | Empty `lineItems` / `total <= 0` warning and saving under `Needs Review` filter |

### Detailed Run Notes

#### `INV-01`: `01_clean_digital.pdf`
- **Extracted vs. Source PDF:** _Pending PDF upload_
- **What the tool got wrong:** _Pending PDF upload_
- **How I checked it:** _Compare extracted vendor, invoice #, dates, line items, and totals side-by-side against the PDF preview, approve to MongoDB, and verify it appears under **Saved Invoices**._

#### `INV-02`: `02_messy_scan.png`
- **Extracted vs. Source Image:** _Pending scan upload_
- **What the tool got wrong:** _Pending scan upload_
- **How I checked it:** _Rotate/zoom the scan in the side-by-side viewer, check which blurry fields triggered `uncertainFields` warnings, correct any misread values, and verify status updates live._

#### `INV-03`: `03_math_mismatch.pdf`
- **Extracted vs. Source PDF:** _Pending PDF upload_
- **What the tool got wrong:** _Pending PDF upload_
- **How I checked it:** _Verify AI preserved the wrong printed math (did not auto-fix it), confirm **Approve & Save Invoice** stays disabled (`Blocked`), and verify `POST /api/invoices` rejects invalid math with `400`._

#### `INV-04`: `04_missing_fields.pdf`
- **Extracted vs. Source PDF:** _Pending PDF upload_
- **What the tool got wrong:** _Pending PDF upload_
- **How I checked it:** _Verify missing required fields block approval while ambiguous dates (`DD/MM` vs `MM/DD`) trigger `Needs Review` warnings._

#### `INV-05`: `05_duplicate_of_01.pdf`
- **Extracted vs. Source PDF:** _Pending PDF upload_
- **What the tool got wrong:** _Pending PDF upload_
- **How I checked it:** _Upload after saving `INV-01`, verify `DuplicateBlockedCard` blocks re-submission, and confirm `POST /api/invoices` returns `409 Conflict`._

#### `INV-06`: `06_credit_note_or_summary.pdf`
- **Extracted vs. Source PDF:** _Pending PDF upload_
- **What the tool got wrong:** _Pending PDF upload_
- **How I checked it:** _Verify `Needs Review` warning is shown, approve the invoice, and confirm it appears under the **Needs Review** filter on `/saved-invoices`._
