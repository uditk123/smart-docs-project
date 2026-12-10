# Questions & Assumptions

This note captures the discovery questions needed to build a trustworthy invoice triage tool for a real city council, any answers obtained, and the working assumptions made where answers were unavailable.

---

## 1. Questions I Asked (and Answers Received)

> _Note: If the Vector challenge portal includes a customer Q&A chat, record exact questions and answers here._

| # | Question | Answer Received | Impact on Design |
|---|----------|-----------------|------------------|
| 1 | _Pending portal check_ | _Pending_ | |

---

## 2. Questions I Would Still Ask the City Council

### Workflow & Volume
1. **Weekly volume & batching:** "Hundreds of invoices a week" — do clerks process them one-by-one as emails arrive, or in daily batches (e.g., 50 PDFs at once)?
2. **Multi-invoice PDFs:** Do suppliers or scanners ever bundle multiple invoices into one multi-page PDF?
3. **Credit notes & adjustments:** How should credit notes (negative totals) or partial/deposit invoices be flagged so they aren't confused with regular invoices or duplicates?

### Integration & Master Data
4. **Target payment system:** What exact columns, date format (`YYYY-MM-DD` vs `DD/MM/YYYY`), and tax codes does the council's payment system require on export?
5. **Approved vendor list & PO matching:** Does the accounts team have a supplier master CSV/API and open Purchase Order list we can cross-check against?
6. **Historical invoice log:** Can we import the past 6–12 months of `(vendor, invoice_number, total, date)` hashes to catch duplicates of invoices already paid *before* this tool went live?

### Compliance, Security & Governance
7. **Data residency & PII policy:** Invoices can contain supplier bank account/IBAN details, addresses, and personal names (sole traders). Are cloud AI APIs with zero-data-retention acceptable, or is self-hosted/VPC inference required?
8. **Audit & retention requirements:** What audit log fields (timestamp, clerk ID, original file hash, AI raw output vs. clerk-edited values) must be retained for council auditors?
9. **Approval hierarchy:** Above what amount (or for what exception types) is a second reviewer or budget-holder sign-off required?

---

## 3. Assumptions Made (and Why)

| Area | Assumption | Rationale & Fallback |
|------|------------|----------------------|
| **Input formats** | Invoices arrive as digital PDFs, scanned PDFs, or images (PNG/JPG/WebP), usually 1–5 pages each. | Multimodal vision+PDF extraction handles both text PDFs and messy scans uniformly without brittle OCR pipelines. |
| **Core extracted fields** | Vendor name, vendor tax/ABN/VAT ID, invoice number, invoice date, due date, PO number (optional), currency, line items (description, qty, unit price, tax, line total), subtotal, tax total, grand total. | Covers standard municipal accounts payable fields; clerk can edit any field before approving. |
| **Trust & "Safe to Approve" definition** | An invoice is **Safe to Approve** only when: (1) required fields are present, (2) AI confidence is high on all required fields, (3) deterministic math checks pass within a small rounding tolerance (`±0.02`), (4) dates are coherent, and (5) no duplicate is detected. | Clerks should never rely solely on AI "confidence"—deterministic arithmetic and duplicate rules catch silent hallucinations. |
| **Duplicate definition** | Exact match on normalized `(vendor_name + invoice_number)`, OR fuzzy warning on `(normalized_vendor + total_amount + invoice_date)`. | Directly addresses the council's incident ("Last month one invoice was paid twice") while surfacing near-duplicates for human review. |
| **Export format** | Clerks review/fix exceptions in the web UI and export approved records as clean CSV or JSON matching standard AP schemas. | Without direct ERP credentials, standardized CSV/JSON lets staff upload immediately with zero retyping. |
| **Scale & persistence** | Invoice records are stored in MongoDB via Mongoose (`fileHash`, normalized `vendor + invoiceNumber`, validation flags, and clerk approval state) so the app works identically locally and on free cloud hosting (MongoDB Atlas + Render + Vercel). | Schema validation enforces data integrity and indexed fields make duplicate checks fast and reliable across sessions. |
