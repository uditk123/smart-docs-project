import { GoogleGenAI, Type } from '@google/genai';

const invoiceResponseSchema = {
  type: Type.OBJECT,
  properties: {
    vendor: { type: Type.STRING, nullable: true },
    invoiceNumber: { type: Type.STRING, nullable: true },
    invoiceDate: { type: Type.STRING, nullable: true },
    dueDate: { type: Type.STRING, nullable: true },
    currency: { type: Type.STRING, nullable: true },
    lineItems: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          description: { type: Type.STRING },
          quantity: { type: Type.NUMBER, nullable: true },
          unitPrice: { type: Type.NUMBER, nullable: true },
          lineTotal: { type: Type.NUMBER, nullable: true },
        },
        required: ['description'],
      },
    },
    subtotal: { type: Type.NUMBER, nullable: true },
    tax: { type: Type.NUMBER, nullable: true },
    total: { type: Type.NUMBER, nullable: true },
    uncertainFields: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['lineItems', 'uncertainFields'],
};

const EXTRACTION_PROMPT = `You are an invoice data extraction assistant for a city council accounts team.
Read the attached supplier invoice (PDF or scanned image) carefully and extract structured fields.

Rules:
1. Extract the exact text and numbers shown on the invoice. Do NOT fix or recalculate wrong math on the invoice — preserve the printed numbers so our validator can catch discrepancies.
2. Never guess missing or illegible fields. If a field is missing or unreadable, set it to null.
3. Format invoiceDate and dueDate as YYYY-MM-DD when unambiguous. If a numeric date like 04/05/2026 is ambiguous (DD/MM vs MM/DD), preserve it as printed or pick the best reading AND include "invoiceDate" or "dueDate" in uncertainFields.
4. For currency, return a 3-letter code like USD, GBP, EUR, INR, AUD (default to USD only if $ is shown with no country clue).
5. In uncertainFields, list any field names (from: vendor, invoiceNumber, invoiceDate, dueDate, lineItems, subtotal, tax, total) where the scan is blurry, rotated, handwritten, smudged, cut off, or ambiguous.`;

/**
 * Sends a PDF or image buffer to Gemini and returns structured invoice JSON.
 */
export async function extractInvoiceWithAI(fileBuffer, mimeType) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const err = new Error('GEMINI_API_KEY is not configured in server/.env');
    err.statusCode = 500;
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        inlineData: {
          data: fileBuffer.toString('base64'),
          mimeType,
        },
      },
      EXTRACTION_PROMPT,
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: invoiceResponseSchema,
      temperature: 0,
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }

  const parsed = JSON.parse(rawText);

  return {
    vendor: parsed.vendor ?? '',
    invoiceNumber: parsed.invoiceNumber ?? '',
    invoiceDate: parsed.invoiceDate ?? '',
    dueDate: parsed.dueDate ?? '',
    currency: parsed.currency || 'USD',
    lineItems: Array.isArray(parsed.lineItems) ? parsed.lineItems : [],
    subtotal: parsed.subtotal ?? null,
    tax: parsed.tax ?? 0,
    total: parsed.total ?? null,
    uncertainFields: Array.isArray(parsed.uncertainFields) ? parsed.uncertainFields : [],
  };
}
