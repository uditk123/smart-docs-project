# City Council Invoice Triage Tool: <Your Name>

> **Assessment:** SmartDocs Vector Challenge  
> **Live Link:** `<link once deployed, or local demo>`  
> **Demo Video:** `<link to 3–5 minute video>`

---

## The problem, in my words

A city council's accounts payable team receives hundreds of supplier invoices every week as digital PDFs and scanned images. Manually retyping vendor names, invoice numbers, dates, line items, and totals into the payment system is slow, error-prone, and recently led to an invoice being paid twice.

The goal is **not** blind automation—it is a small, trustworthy web tool where AI extracts the structured data, **deterministic code verifies the math and checks for duplicates**, and a clerk can see at a glance what is **Safe to Approve**, what **Needs a Human Look**, and what is **Blocked** before anything enters the payment ledger.

---

## Questions I asked (and the answers), and questions I'd still ask

See also: [docs/QUESTIONS_AND_ASSUMPTIONS.md](./docs/QUESTIONS_AND_ASSUMPTIONS.md)

### Questions asked & answers received
<!-- Record any Q&A from the challenge portal or stakeholder here. -->

### Questions I'd still ask the council
- **Volume & batching:** How many invoices arrive at peak times, and do clerks upload them one-by-one or in batches?
- **Payment system & export format:** Which payment/ERP system does the council use, and what exact CSV/JSON columns does it expect?
- **Purchase Order (PO) & approved suppliers:** Can we validate against an approved supplier list and open PO numbers?
- **Duplicate rules:** How should credit notes or split/partial invoices be handled so they aren't falsely flagged as duplicates?
- **Data privacy & retention:** Are supplier bank details/PII allowed through cloud AI APIs, and how long must audit records be kept?

---

## Assumptions I made

See [docs/QUESTIONS_AND_ASSUMPTIONS.md](./docs/QUESTIONS_AND_ASSUMPTIONS.md) for the full list and rationale:
- **AI extracts, code verifies:** The LLM never "fixes" bad arithmetic on an invoice; it extracts printed numbers and flags blurry/ambiguous fields in `uncertainFields`, while deterministic JavaScript validates every calculation (`±0.02` rounding tolerance).
- **Human-in-the-loop before saving:** Extraction (`POST /api/extract`) returns a preview without persisting anything; only clerk-reviewed invoices saved via `POST /api/invoices` enter MongoDB.
- **Duplicate definition:** An invoice is blocked if its exact SHA-256 `fileHash` or case-insensitive `(vendor + invoiceNumber)` already exists in MongoDB.
- **Known limits:** Currently validates arithmetic and duplicates against saved records in MongoDB (does not yet match against a council PO master table or ERP supplier directory).

---

## What I built and how to run it

### Current Progress
- [x] **Backend (`server/`) — Completed & tested via Postman**
- [ ] **Frontend (`client/`) — Next step (React + Tailwind CSS + Axios)**

### Tech Stack
- **Backend:** Node.js, Express, Multer (in-memory upload up to 5 MB)
- **Database:** MongoDB + Mongoose (schema validation + code-level duplicate detection)
- **AI Extraction:** Google Gemini API (`@google/genai`, `gemini-3.5-flash-lite`) — reads both PDFs and image scans
- **Frontend (Planned):** React (Vite), Tailwind CSS, Axios

### Backend Architecture (`server/`)

```text
server/
├── index.js                         # Express app, CORS, JSON parser, /health, error middleware
├── config/db.js                     # MongoDB connection helper
├── models/Invoice.js                # Clean Mongoose schema (core fields, fileHash, issues, triageStatus)
├── middleware/uploadMiddleware.js   # Multer memoryStorage, 5 MB limit, PDF/PNG/JPG/WebP filter
├── services/
│   ├── aiExtractor.js               # Gemini structured JSON extraction + retry & safe 429/503/502 errors
│   ├── validator.js                 # Deterministic required-field, date, line-item & total math checks
│   └── duplicateCheck.js            # Checks MongoDB by exact SHA-256 fileHash & vendor + invoiceNumber
├── controllers/invoiceController.js # Request handlers with AI-unavailable graceful fallback
└── routes/invoiceRoutes.js          # Route definitions with JSDoc API documentation
```

### API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Basic server health check (`{ status: "running", message: "OK" }`) |
| `POST` | `/api/extract` | Upload invoice (`multipart/form-data`, field `invoice`) → AI extraction + duplicate & math validation preview (returns safe `aiUnavailable: true` fallback if Gemini is busy instead of `500`) |
| `POST` | `/api/invoices` | Re-validate clerk-edited invoice and save approved record to MongoDB (`409` on duplicate, `400` on math/field error) |
| `GET` | `/api/invoices` | List all saved invoices from MongoDB (newest first) |
| `DELETE` | `/api/invoices/:id` | Delete a saved invoice by MongoDB `_id` |

### Key Backend Design Choices
1. **Separate `/extract` and `/invoices` routes:** Prevents unreviewed AI mistakes or abandoned uploads from polluting MongoDB and causing false duplicate alerts.
2. **Deterministic trust layer (`validator.js`):** Checks `quantity × unitPrice ≈ lineTotal`, `sum(lineItems) ≈ subtotal`, `subtotal + tax ≈ total`, date validity (`YYYY-MM-DD`, `dueDate >= invoiceDate`), and `uncertainFields` to assign `safe_to_approve`, `needs_review`, or `blocked`.
3. **Graceful AI failure handling:** Retries once on `429`/`503`; if Gemini remains busy due to high traffic, `/api/extract` returns `200` with `aiUnavailable: true`, a clear message, `fileHash` duplicate check, and an empty manual-entry payload.

### How to Run the Backend Locally

```bash
cd server
npm install
cp .env.example .env
# Set GEMINI_API_KEY and MONGODB_URI in server/.env
npm run dev
```

Server runs on `http://localhost:5000` (`GET http://localhost:5000/health`).

---

## How I checked it works

- **Backend API verification (Postman):** Tested `POST /api/extract` with a real sample PDF (`invoice 2 correct.pdf` from Sliced Invoices) and verified structured extraction (`vendor`, `invoiceNumber`, `dates`, `lineItems`, `subtotal`, `tax`, `total`) and `triageStatus: "safe_to_approve"`. Tested `POST /api/invoices` saving to MongoDB and duplicate blocking.
- Full 5+ invoice verification matrix (including messy scans, math errors, missing fields, and duplicates) will be logged in [docs/VERIFICATION_LOG.md](./docs/VERIFICATION_LOG.md) once the UI is wired up.

---

## How I used AI tools

<!-- Honest summary of how AI coding tools and the Gemini extraction API were used, and how every line of code and test case was checked. -->

---

## What I'd do next with more time

<!-- Prioritized next steps: PO matching, supplier master check, batch folder upload, role-based access & audit logs. -->

---

## Demo: <link to a 3–5 minute video>
