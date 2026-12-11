import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { approveInvoice, extractInvoice } from '../api/invoiceApi';
import { formatUserMessage, normalizeApiError } from '../api/httpClient';
import { validateInvoiceDraft } from '../utils/validator';
import UploadDropzone from '../components/UploadDropzone';
import DocumentPreview from '../components/DocumentPreview';
import InvoiceReviewForm from '../components/InvoiceReviewForm';
import DuplicateBlockedCard from '../components/DuplicateBlockedCard';

function createDraftFromResponse(res) {
  return {
    vendor: res.vendor ?? '',
    invoiceNumber: res.invoiceNumber ?? '',
    invoiceDate: res.invoiceDate ?? '',
    dueDate: res.dueDate ?? '',
    currency: res.currency || 'USD',
    lineItems: Array.isArray(res.lineItems) ? res.lineItems : [],
    subtotal: res.subtotal ?? null,
    tax: res.tax ?? 0,
    total: res.total ?? null,
    fileName: res.fileName ?? '',
    fileHash: res.fileHash ?? '',
    uncertainFields: Array.isArray(res.uncertainFields) ? res.uncertainFields : [],
  };
}

export default function UploadReviewPage({ onSavedInvoice }) {
  const navigate = useNavigate();

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState(null);

  const [extractedSnapshot, setExtractedSnapshot] = useState(null);
  const [draft, setDraft] = useState(null);
  const [duplicateIssuesFromServer, setDuplicateIssuesFromServer] = useState([]);
  const [aiMeta, setAiMeta] = useState({ unavailable: false, message: null });

  const [isSaving, setIsSaving] = useState(false);
  const [saveServerError, setSaveServerError] = useState(null);
  const [allowDuplicateOverride, setAllowDuplicateOverride] = useState(false);

  const extractAbortRef = useRef(null);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const runExtraction = useCallback(async (file) => {
    if (extractAbortRef.current) {
      extractAbortRef.current.abort();
    }
    const controller = new AbortController();
    extractAbortRef.current = controller;

    setSelectedFile(file);
    setIsExtracting(true);
    setExtractError(null);
    setSaveServerError(null);
    setAllowDuplicateOverride(false);

    try {
      const result = await extractInvoice(file, { signal: controller.signal });
      const initialDraft = createDraftFromResponse(result);
      const dupIssues = (result.issues || []).filter(
        (i) =>
          i.field === 'file' ||
          (i.field === 'invoiceNumber' && i.message?.toLowerCase().includes('duplicate'))
      );

      setExtractedSnapshot(result);
      setDraft(initialDraft);
      setDuplicateIssuesFromServer(dupIssues);
      setAiMeta({
        unavailable: Boolean(result.aiUnavailable),
        message: result.aiUnavailable
          ? formatUserMessage(
              result.message,
              'The AI extraction service is temporarily busy. Please retry in a few seconds, or enter the fields manually below.'
            )
          : null,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (!normalized.isCanceled) {
        setExtractError(normalized.message);
        setDraft(null);
        setExtractedSnapshot(null);
      }
    } finally {
      setIsExtracting(false);
    }
  }, []);

  const handleCancelExtract = () => {
    if (extractAbortRef.current) {
      extractAbortRef.current.abort();
    }
    setIsExtracting(false);
    setSelectedFile(null);
  };

  const handleDiscardDraft = () => {
    setSelectedFile(null);
    setExtractedSnapshot(null);
    setDraft(null);
    setDuplicateIssuesFromServer([]);
    setAiMeta({ unavailable: false, message: null });
    setExtractError(null);
    setSaveServerError(null);
    setAllowDuplicateOverride(false);
  };

  const handleResetDraft = () => {
    if (!extractedSnapshot) return;
    setDraft(createDraftFromResponse(extractedSnapshot));
    const dupIssues = (extractedSnapshot.issues || []).filter(
      (i) =>
        i.field === 'file' ||
        (i.field === 'invoiceNumber' && i.message?.toLowerCase().includes('duplicate'))
    );
    setDuplicateIssuesFromServer(dupIssues);
    setSaveServerError(null);
  };

  const handleChangeDraft = (nextDraft) => {
    if (
      draft &&
      (nextDraft.vendor !== draft.vendor || nextDraft.invoiceNumber !== draft.invoiceNumber)
    ) {
      setDuplicateIssuesFromServer((prev) => prev.filter((i) => i.field === 'file'));
    }
    setSaveServerError(null);
    setDraft(nextDraft);
  };

  const liveValidation = useMemo(() => {
    if (!draft) return { issues: [], triageStatus: 'needs_review' };
    return validateInvoiceDraft(draft, duplicateIssuesFromServer);
  }, [draft, duplicateIssuesFromServer]);

  const handleApprove = async () => {
    if (!draft) return;
    setIsSaving(true);
    setSaveServerError(null);

    try {
      const saved = await approveInvoice({
        vendor: draft.vendor,
        invoiceNumber: draft.invoiceNumber,
        invoiceDate: draft.invoiceDate,
        dueDate: draft.dueDate,
        currency: draft.currency,
        lineItems: draft.lineItems,
        subtotal: draft.subtotal ?? null,
        tax: draft.tax ?? 0,
        total: draft.total,
        fileName: draft.fileName,
        fileHash: draft.fileHash,
        uncertainFields: draft.uncertainFields,
      });

      onSavedInvoice(saved);
      handleDiscardDraft();
      navigate('/saved-invoices', { state: { approvedInvoice: saved } });
    } catch (err) {
      const normalized = normalizeApiError(err);
      setSaveServerError(normalized.message);
      if (normalized.status === 409 && normalized.issues.length > 0) {
        setDuplicateIssuesFromServer(
          normalized.issues.filter((i) => i.field === 'file' || i.field === 'invoiceNumber')
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (!draft) {
    return (
      <div className="max-w-xl mx-auto pt-2 sm:pt-5 space-y-5">
        <div className="text-center space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Approve Supplier Invoices
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            Upload a PDF or scan to extract details, verify math, and prevent duplicate payments.
          </p>
        </div>

        <UploadDropzone
          onFileSelected={runExtraction}
          isExtracting={isExtracting}
          onCancelExtract={handleCancelExtract}
        />

        {extractError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
          >
            {extractError}
          </div>
        )}
      </div>
    );
  }

  const hasDuplicateBlock = duplicateIssuesFromServer.some((i) => i.severity === 'error');
  const isExactFileDuplicate = duplicateIssuesFromServer.some(
    (i) => i.field === 'file' && i.severity === 'error'
  );

  if (draft && hasDuplicateBlock && (isExactFileDuplicate || !allowDuplicateOverride)) {
    return (
      <DuplicateBlockedCard
        fileName={draft.fileName || selectedFile?.name}
        duplicateIssues={duplicateIssuesFromServer}
        isExactFileDuplicate={isExactFileDuplicate}
        onUploadAnother={handleDiscardDraft}
        onReviewAnyway={() => setAllowDuplicateOverride(true)}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5">
        <DocumentPreview file={selectedFile} previewUrl={previewUrl} />
      </div>
      <div className="lg:col-span-7">
        <InvoiceReviewForm
          draft={draft}
          onChangeDraft={handleChangeDraft}
          validation={liveValidation}
          aiUnavailable={aiMeta.unavailable}
          aiMessage={aiMeta.message}
          serverError={saveServerError}
          isExtracting={isExtracting}
          isSaving={isSaving}
          onRetryAi={() => selectedFile && runExtraction(selectedFile)}
          onResetDraft={handleResetDraft}
          onDiscard={handleDiscardDraft}
          onApprove={handleApprove}
        />
      </div>
    </div>
  );
}
