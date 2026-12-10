# Sample Test Invoices

Store at least **5–6 realistic test invoices** here (covering both clean digital PDFs and messy/adversarial cases) to test extraction, math checks, and duplicate prevention:

1. `01_clean_digital.pdf` — Standard digital supplier invoice (expected: **Safe to Approve**)
2. `02_messy_scan.png` — Tilted, noisy, low-contrast scan or mobile photo (expected: **Needs Human Review**)
3. `03_math_mismatch.pdf` — Invoice where `qty * unit_price` or line sum != grand total (expected: **Blocked / Math Mismatch**)
4. `04_missing_fields.pdf` — Invoice missing invoice number or containing ambiguous `04/05/2026` dates (expected: **Needs Human Review**)
5. `05_duplicate_of_01.pdf` — Same vendor + invoice number uploaded again (expected: **Duplicate Alert**)
6. `06_discount_and_mixed_tax.pdf` — Multi-line invoice with discount, shipping, and mixed tax items
