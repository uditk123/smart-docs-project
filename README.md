# SmartDocs — City Council Invoice Triage: `Udit kumar`

> **Assessment:** SmartDocs Vector Challenge  
> **Live Backend API:** https://smart-docs-project.onrender.com ([Health](https://smart-docs-project.onrender.com/health))  
> **Live Frontend Link:** `<link once deployed, or http://localhost:5173 locally>`

---

## The problem, in my words

A city council's accounts payable team receives hundreds of supplier invoices every week as digital PDFs and scanned images. Manually retyping vendor names, invoice numbers, dates, line items, and totals into the payment system is slow, error-prone, and recently led to an invoice being paid twice.

The goal is **not** blind automation—it is a trustworthy human-in-the-loop web application where AI extracts structured data from PDFs and scans, **deterministic code verifies every calculation and checks for duplicates**, and a clerk can see immediately what is **Safe to Approve**, what **Needs Review**, and what is **Blocked** before anything enters the payment ledger.

---

## Questions I asked (and the answers), and questions I'd still ask

### Question I asked
> **"Should the system automatically flag duplicate invoices based on vendor name, invoice number, and invoice amount, or should it also check for similar invoices with slightly different details?"**

*(Recorded alongside full test scenarios in [samples/invoices/README.md](./samples/invoices/README.md).)*

### Questions I'd still ask the council
- **Near-duplicate & credit note rules:** Should similar invoices (same vendor + same total + close date, but slightly different invoice number) trigger a soft warning, and how should credit notes (negative totals) or split payments be handled?
- **Volume & batching:** How many invoices arrive at peak times, and do clerks upload them one-by-one or in daily batches?
- **Payment system & export format:** Which payment/ERP system does the council use, and what exact CSV/API schema does it expect?
- **Purchase Order (PO) & approved suppliers:** Can we cross-check invoices against an approved supplier list and open PO numbers?
- **Data privacy & retention:** Are supplier bank details/PII permitted through cloud AI APIs, and what audit history must be retained?

---

## Assumptions I made

- **AI extracts, deterministic code verifies:** The LLM never "fixes" wrong arithmetic on an invoice; `aiExtractor.js` preserves printed numbers and flags blurry/ambiguous fields in `uncertainFields`, while deterministic JavaScript (`validator.js`, mirrored on the client) checks `quantity × unitPrice ≈ lineTotal`, `sum(lineItems) ≈ subtotal`, `subtotal + tax ≈ total` (`±0.02` tolerance), `YYYY-MM-DD` date validity, and `dueDate >= invoiceDate`.
- **Human-in-the-loop before persistence:** Extraction (`POST /api/extract`) returns a preview without writing to MongoDB. Only clerk-reviewed invoices submitted via `POST /api/invoices` (which re-runs all validation and duplicate checks server-side) are saved.
- **Duplicate handling:** An invoice is blocked if its exact SHA-256 `fileHash` or case-insensitive `(vendor + invoiceNumber)` already exists in MongoDB. On the UI, exact file duplicates are strictly blocked via `DuplicateBlockedCard`, while name-based duplicates offer a **Review & Edit Anyway** option in case OCR misread an invoice number digit.
- **Graceful AI degradation:** If the Gemini service is busy or unavailable (`503`/`429`), `/api/extract` returns a safe fallback (`aiUnavailable: true`) with an editable manual-entry template and `fileHash` duplicate protection—and the UI translates raw API JSON errors into user-friendly messages.
- **Known limits:** Currently validates arithmetic and duplicates against saved records in MongoDB (does not yet match against a council PO master table or ERP supplier directory).

---

## What I built and how to run it

### Tech Stack
- **Frontend (`client/`):** React 18, Vite, React Router (`react-router-dom`), Tailwind CSS, Axios, Lucide Icons
- **Backend (`server/`):** Node.js, Express, Multer (in-memory upload up to 5 MB)
- **Database:** MongoDB + Mongoose (`Invoice` schema + code-level duplicate check)
- **AI Extraction:** Google Gemini API (`@google/genai`, `gemini-3.5-flash-lite`) supporting both PDFs and scanned images (`PNG`, `JPG`, `WebP`)

### Project Architecture

```text
├── server/
│   ├── index.js                         # Express app, CORS, JSON parser, /health, upload error handler
│   ├── config/db.js                     # MongoDB connection helper
│   ├── models/Invoice.js                # Mongoose schema (core fields, fileHash, issues, triageStatus)
│   ├── middleware/uploadMiddleware.js   # Multer memoryStorage, 5 MB limit, PDF/PNG/JPG/WebP filter
│   ├── services/
│   │   ├── aiExtractor.js               # Gemini structured JSON extraction (preserves printed math)
│   │   ├── validator.js                 # Deterministic required-field, date, line-item & total math checks
│   │   └── duplicateCheck.js            # Checks MongoDB by exact SHA-256 fileHash & vendor + invoiceNumber
│   ├── controllers/invoiceController.js # Extract, approve, list, delete handlers + AI fallback
│   └── routes/invoiceRoutes.js          # Route definitions & JSDoc docs
├── client/
│   ├── index.html & tailwind.config.js  # Vite entry & light-orange Tailwind theme
│   └── src/
│       ├── App.jsx                      # BrowserRouter ("/" & "/saved-invoices") + shared ledger state
│       ├── api/                         # httpClient.js (Axios + error sanitizer) & invoiceApi.js
│       ├── hooks/useInvoices.js         # Fetches, adds, and deletes saved invoices
│       ├── pages/
│       │   ├── UploadReviewPage.jsx     # Upload dropzone, duplicate guard card, side-by-side review
│       │   └── SavedInvoicesPage.jsx    # Separate page for saved invoices (filter, inspect, delete)
│       ├── components/                  # Header, UploadDropzone, DocumentPreview, InvoiceReviewForm,
│       │                                # IssuesPanel, DuplicateBlockedCard, InvoiceDetailModal, TriageBadge, ErrorBoundary
│       └── utils/                       # validator.js (live client check mirror) & formatters.js
└── samples/invoices/README.md           # 6-invoice test suite, Q&A notes & verification log template
```

### API Endpoints

Base URL: `https://smart-docs-project.onrender.com` (Production on Render) · `http://localhost:5000` (Local)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Server health check (`{ status: "running", message: "OK" }`) |
| `POST` | `/api/extract` | Upload invoice (`multipart/form-data`, field `invoice`) → AI extraction + duplicate & math validation preview (returns safe `aiUnavailable: true` fallback if Gemini is busy) |
| `POST` | `/api/invoices` | Re-validate clerk-edited invoice and save approved record to MongoDB (`409` on duplicate, `400` on math/field error) |
| `GET` | `/api/invoices` | List all saved invoices from MongoDB (newest first) |
| `DELETE` | `/api/invoices/:id` | Delete a saved invoice by MongoDB `_id` |

### How to Run Locally

#### 1. Start the Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env
# Set GEMINI_API_KEY, GEMINI_MODEL (optional, defaults to gemini-3.5-flash-lite), and MONGODB_URI in server/.env
npm run dev
```
Backend runs on `http://localhost:5000` (`GET http://localhost:5000/health`).

#### 2. Start the Frontend (`client/`)
```bash
cd client
npm install
cp .env.example .env
# VITE_API_URL uses http://localhost:5000 locally in client/.env (production builds fall back to https://smart-docs-project.onrender.com)
npm run dev
```
Frontend runs on `http://localhost:5173`.

#### 3. Production Frontend Build & Deployment
```bash
cd client
npm run build
```
When deploying `client/` (e.g., on Vercel), set `VITE_API_URL=https://smart-docs-project.onrender.com` (also used as the production fallback in `client/src/api/httpClient.js`) and add the deployed frontend origin to `CLIENT_URL` in the Render backend environment.

---

## How I checked it works

- **Backend API verification (Postman):** Tested `POST /api/extract` with a sample PDF (`invoice 2 correct.pdf`) and verified structured extraction (`vendor`, `invoiceNumber`, `dates`, `lineItems`, `subtotal`, `tax`, `total`) and `triageStatus: "safe_to_approve"`. Verified `POST /api/invoices` saving to MongoDB and duplicate blocking.
- **Frontend build & route verification:** Ran `npm run build` (`vite build`) in `client/` after final edits (built cleanly in `3.13s` with zero errors) and verified live endpoints (`http://localhost:5000/health`, `http://localhost:5173/`, and `http://localhost:5173/saved-invoices` returning HTTP `200`).
- **Multi-invoice test suite:** Added a 6-case verification template (`INV-01` through `INV-06` covering clean PDFs, messy scans, math mismatches, missing/ambiguous fields, duplicates, and credit notes/summaries) in [samples/invoices/README.md](./samples/invoices/README.md) to log detailed per-invoice results as sample PDFs are added.

---

## How I used AI tools

- **Runtime document extraction (`@google/genai`):** Used Gemini (`gemini-3.5-flash-lite`) with a strict JSON response schema (`aiExtractor.js`) solely to transcribe printed invoice fields and flag illegible regions in `uncertainFields`. All arithmetic checks, date validation, and duplicate detection run in deterministic JavaScript (`validator.js` and `duplicateCheck.js`), never inside the LLM.
- **AI coding assistance:** Used AI assistance to scaffold the React + Tailwind frontend (`client/`), Axios error normalization, and component structure; reviewed every API contract against `server/controllers/invoiceController.js` and `server/services/validator.js`, removed unnecessary UI clutter, and verified builds and live routes locally.

---

## What I'd do next with more time

1. **Automated unit & integration tests:** Add Vitest/Node test suites covering `validator.js`, `duplicateCheck.js`, and React form edge cases.
2. **Fuzzy near-duplicate warnings:** Flag potential near-duplicates (e.g., same normalized vendor + same grand total + close date, even when invoice numbers differ slightly).
3. **PO & approved supplier matching:** Cross-check vendor names and PO numbers against an imported council supplier master list.
4. **ERP export & audit trail:** Add council-formatted CSV/ERP export and immutable audit logs recording raw AI output vs. clerk edits, reviewer ID, and approval timestamps.
5. **Batch invoice upload:** Allow clerks to drop multiple PDFs at once into a triage queue.

---

## Demo: `<link to a 3–5 minute video>`
