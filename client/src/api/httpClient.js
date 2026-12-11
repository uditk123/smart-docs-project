import axios from 'axios';

const DEFAULT_API_URL = import.meta.env.PROD
  ? 'https://smart-docs-project.onrender.com'
  : 'http://localhost:5000';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    Accept: 'application/json',
  },
});

/**
 * Converts raw backend/AI error strings (including stringified JSON from Gemini SDK)
 * into clean, human-readable messages suitable for end users.
 */
export function formatUserMessage(rawMessage, fallback = 'Something went wrong. Please try again.') {
  if (!rawMessage || typeof rawMessage !== 'string') {
    return fallback;
  }

  let text = rawMessage.trim();

  // Unwrap stringified JSON errors (e.g. Gemini API `{"error":{"code":503,"message":...}}`)
  if (text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text);
      const code = parsed?.error?.code ?? parsed?.code;
      const status = parsed?.error?.status ?? parsed?.status;
      const innerMsg = parsed?.error?.message ?? parsed?.message;

      if (code === 503 || status === 'UNAVAILABLE' || code === 429 || status === 'RESOURCE_EXHAUSTED') {
        return 'The AI extraction service is temporarily busy due to high demand. Please retry in a few seconds, or enter the fields manually below.';
      }
      if (typeof innerMsg === 'string' && innerMsg.trim()) {
        text = innerMsg.trim();
      }
    } catch {
      // Not valid JSON; continue with plain-text checks
    }
  }

  const lower = text.toLowerCase();
  if (lower.includes('high demand') || lower.includes('unavailable') || lower.includes('429') || lower.includes('503')) {
    return 'The AI extraction service is temporarily busy due to high demand. Please retry in a few seconds, or enter the fields manually below.';
  }
  if (lower.includes('api_key') || lower.includes('gemini_api_key')) {
    return 'Automatic extraction is currently unavailable. Please enter the invoice details manually below.';
  }
  if (lower.includes('mongodb_uri') || lower.includes('database is not connected')) {
    return 'The invoice database is temporarily unavailable. Please try again in a moment.';
  }

  return text || fallback;
}

/**
 * Normalizes Axios, Multer, Express, and network errors into a consistent shape
 * for UI banners and form feedback.
 */
export function normalizeApiError(error) {
  if (axios.isCancel(error) || error?.code === 'ERR_CANCELED') {
    return {
      isCanceled: true,
      isNetworkError: false,
      status: 0,
      message: 'Request canceled.',
      issues: [],
      triageStatus: null,
    };
  }

  if (!error?.response) {
    return {
      isCanceled: false,
      isNetworkError: true,
      status: 0,
      message:
        error?.code === 'ECONNABORTED'
          ? 'The request took too long to respond. Please try again.'
          : 'Unable to connect to the server. Please check that the backend is running and try again.',
      issues: [],
      triageStatus: null,
    };
  }

  const { status, data } = error.response;
  const rawMessage =
    data?.message ||
    data?.error ||
    (status >= 500
      ? 'The server ran into a problem. Please try again in a moment.'
      : 'Could not complete your request. Please check the details and try again.');

  return {
    isCanceled: false,
    isNetworkError: false,
    status,
    message: formatUserMessage(rawMessage),
    issues: Array.isArray(data?.issues) ? data.issues : [],
    triageStatus: data?.triageStatus || null,
  };
}
