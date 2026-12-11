import { useRef, useState } from 'react';
import { Loader2, Upload, UploadCloud, XCircle } from 'lucide-react';
import { ALLOWED_UPLOAD_TYPES, MAX_FILE_SIZE_BYTES } from '../utils/validator';
import { formatFileSize } from '../utils/formatters';

export default function UploadDropzone({
  onFileSelected,
  isExtracting,
  onCancelExtract,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState(null);

  const validateAndEmit = (file) => {
    setLocalError(null);
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    const allowedExt = ['pdf', 'png', 'jpg', 'jpeg', 'webp'].includes(ext);
    if (!ALLOWED_UPLOAD_TYPES.has(file.type) && !allowedExt) {
      setLocalError('Unsupported format. Please upload a PDF, PNG, JPG, or WebP invoice.');
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setLocalError(
        `File is ${formatFileSize(file.size)}. Maximum allowed size is 5 MB.`
      );
      return;
    }

    onFileSelected(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isExtracting) return;
    validateAndEmit(e.dataTransfer?.files?.[0]);
  };

  const handleInputChange = (e) => {
    validateAndEmit(e.target.files?.[0]);
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-white p-2.5 border border-orange-200/80 shadow-[0_4px_20px_-4px_rgba(249,115,22,0.08)]">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!isExtracting) setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={handleDrop}
          onClick={() => !isExtracting && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !isExtracting) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`rounded-xl border-2 border-dashed transition-all cursor-pointer select-none px-6 py-8 sm:py-10 ${
            isExtracting
              ? 'border-orange-300 bg-orange-50/50 cursor-wait'
              : isDragging
                ? 'border-orange-500 bg-orange-50/80'
                : 'border-orange-200 hover:border-orange-400 hover:bg-orange-50/40'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
            onChange={handleInputChange}
            className="hidden"
            disabled={isExtracting}
          />

          {isExtracting ? (
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
              <p className="text-sm font-semibold text-slate-900">Reading Invoice Details…</p>
              <p className="text-xs text-slate-500 mt-1">
                Extracting line items, verifying math, and checking for duplicates
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCancelExtract();
                }}
                className="mt-5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-orange-200 bg-white text-xs font-medium text-slate-700 hover:bg-orange-50 transition"
              >
                Cancel Upload
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 border border-orange-200/70 flex items-center justify-center mb-4">
                <UploadCloud className="w-4 h-4" />
              </div>
              <p className="text-base font-semibold text-slate-900">Upload a Supplier Invoice</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Drag and drop a PDF or scanned image here, or click below to browse
              </p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-orange-500/20 hover:bg-orange-600 transition"
              >
                <Upload className="w-3 h-3" />
                Choose Invoice File
              </button>

              <p className="text-[11px] text-slate-400 mt-3">
                Supports PDF, PNG, JPG, or WebP · Up to 5 MB
              </p>
            </div>
          )}
        </div>
      </div>

      {localError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700"
        >
          <XCircle className="w-4 h-4 shrink-0" />
          <span>{localError}</span>
        </div>
      )}
    </div>
  );
}
