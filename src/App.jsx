import { Routes, Route, Navigate, Link } from 'react-router-dom';
import LandingPage from './public/LandingPage';
import CarDetailPage from './public/CarDetailPage';
import AdminLoginPage from './admin/AdminLoginPage';
import AdminPage from './admin/AdminPage';

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-bg text-on-bg flex flex-col items-center justify-center p-page-margin text-center gap-gutter-md">
      <h1 className="font-headline text-title-lg text-on-bg">Halaman tidak ditemukan</h1>
      <p className="font-body text-caption-md text-muted">
        Periksa kembali alamat URL yang Anda buka.
      </p>
      <div className="flex flex-wrap gap-gutter-sm">
        <Link
          to="/"
          className="min-h-11 px-5 py-2 rounded bg-primary text-on-primary font-label text-caption-md inline-flex items-center"
        >
          Ke Beranda
        </Link>
        <Link
          to="/admin/login"
          className="min-h-11 px-5 py-2 rounded bg-surface border border-outline text-on-surface font-label text-caption-md inline-flex items-center"
        >
          Ke Admin
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/mobil/:id" element={<CarDetailPage />} />
      <Route path="/login" element={<Navigate to="/admin/login" replace />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/admin/*" element={<AdminPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
