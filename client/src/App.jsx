import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useInvoices } from './hooks/useInvoices';
import Header from './components/Header';
import UploadReviewPage from './pages/UploadReviewPage';
import SavedInvoicesPage from './pages/SavedInvoicesPage';

export default function App() {
  const {
    invoices,
    loading,
    error,
    deletingId,
    refreshInvoices,
    addSavedInvoice,
    removeInvoice,
  } = useInvoices();

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-[#FFF9F4] bg-[radial-gradient(ellipse_at_top,_rgba(251,146,60,0.12),_transparent_55%)]">
        <Header ledgerCount={invoices.length} />

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
          <Routes>
            <Route
              path="/"
              element={<UploadReviewPage onSavedInvoice={addSavedInvoice} />}
            />
            <Route
              path="/saved-invoices"
              element={
                <SavedInvoicesPage
                  invoices={invoices}
                  loading={loading}
                  error={error}
                  deletingId={deletingId}
                  onRefresh={refreshInvoices}
                  onDelete={removeInvoice}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
