import { useState } from 'react';
import { ExternalLink, FileText, Image as ImageIcon, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import { formatFileSize } from '../utils/formatters';

export default function DocumentPreview({ file, previewUrl }) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  if (!file || !previewUrl) return null;

  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  return (
    <div className="bg-white rounded-2xl border border-orange-200/80 shadow-[0_4px_20px_-4px_rgba(249,115,22,0.08)] flex flex-col overflow-hidden h-full min-h-[560px] lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)]">
      {/* Header */}
      <div className="px-4 py-3 bg-orange-50/50 border-b border-orange-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
            {isPdf ? <FileText className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate" title={file.name}>
              {file.name}
            </p>
            <p className="text-[11px] text-slate-500">
              {isPdf ? 'PDF Document' : 'Scanned Image'} · {formatFileSize(file.size)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!isPdf && (
            <>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                title="Zoom Out"
                className="p-1.5 rounded-lg text-slate-600 hover:text-orange-700 hover:bg-orange-100/70 transition"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] tabular-nums font-medium text-slate-600 w-9 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                title="Zoom In"
                className="p-1.5 rounded-lg text-slate-600 hover:text-orange-700 hover:bg-orange-100/70 transition"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                title="Rotate 90°"
                className="p-1.5 rounded-lg text-slate-600 hover:text-orange-700 hover:bg-orange-100/70 transition"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-orange-200 bg-white text-[11px] font-medium text-slate-700 hover:text-orange-700 hover:bg-orange-50 transition"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Open</span>
          </a>
        </div>
      </div>

      {/* Document Viewport */}
      <div className="flex-1 bg-[#FAF5F0] overflow-auto flex items-center justify-center p-3">
        {isPdf ? (
          <iframe
            title={`Preview of ${file.name}`}
            src={previewUrl}
            className="w-full h-full min-h-[500px] rounded-xl border border-orange-200/70 bg-white shadow-sm"
          />
        ) : (
          <div className="w-full h-full overflow-auto flex items-center justify-center p-2">
            <img
              src={previewUrl}
              alt={file.name}
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
                transformOrigin: 'center center',
              }}
              className="max-w-full max-h-full object-contain rounded-xl shadow-md transition-transform duration-150"
            />
          </div>
        )}
      </div>
    </div>
  );
}
