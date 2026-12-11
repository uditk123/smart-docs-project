import { ArrowLeft, FileCheck2, FolderCheck } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

export default function Header({ ledgerCount }) {
  const { pathname } = useLocation();
  const isSavedPage = pathname === '/saved-invoices';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-orange-200/60">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center shadow-sm shadow-orange-500/20 group-hover:scale-[1.03] transition">
            <FileCheck2 className="w-4 h-4" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-bold tracking-tight text-slate-900">
              SmartDocs
            </span>
            <span className="hidden sm:inline text-xs font-medium text-slate-400">
              Invoice Triage
            </span>
          </div>
        </Link>

        {isSavedPage ? (
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5  rounded-lg bg-white text-xs font-semibold text-slate-700 hover:text-orange-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Upload</span>
          </Link>
        ) : (
          <Link
            to="/saved-invoices"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-black"
          >
            <span>Saved Invoices</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none bg-orange-500 text-white">
              {ledgerCount}
            </span>
          </Link>
        )}
      </div>
    </header>
  );
}
