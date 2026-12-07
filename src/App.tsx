import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FirebaseProvider } from './context/FirebaseContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { SejarahPage } from './pages/SejarahPage';
import { PendaftaranPage } from './pages/PendaftaranPage';
import { LoginPage } from './pages/LoginPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { TahapanSeleksiPage } from './pages/TahapanSeleksiPage';
import { PengumumanPage } from './pages/PengumumanPage';
import { KontakPage } from './pages/KontakPage';
import { PesertaDashboardPage } from './pages/PesertaDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function ParticipantRoute({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useAuth();
  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm font-semibold text-[#D71920]">
        Memeriksa sesi peserta...
      </div>
    );
  }
  if (!user || user.role !== 'participant') {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useAuth();
  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm font-semibold text-[#D71920]">
        Memeriksa sesi administrator...
      </div>
    );
  }
  if (!user || user.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <AuthProvider>
          <BrowserRouter>
            <div className="min-h-screen flex flex-col bg-white text-neutral-900">
              <Navbar />
              <div className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/index.html" element={<Navigate to="/" replace />} />

                  <Route path="/sejarah" element={<SejarahPage />} />
                  <Route path="/sejarah.html" element={<Navigate to="/sejarah" replace />} />

                  <Route path="/pendaftaran" element={<PendaftaranPage />} />
                  <Route path="/pendaftaran.html" element={<Navigate to="/pendaftaran" replace />} />

                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/login.html" element={<Navigate to="/login" replace />} />

                  <Route path="/admin/login" element={<AdminLoginPage />} />

                  <Route path="/tahapan-seleksi" element={<TahapanSeleksiPage />} />
                  <Route path="/tahapan-seleksi.html" element={<Navigate to="/tahapan-seleksi" replace />} />

                  <Route path="/pengumuman" element={<PengumumanPage />} />
                  <Route path="/pengumuman.html" element={<Navigate to="/pengumuman" replace />} />

                  <Route path="/kontak" element={<KontakPage />} />
                  <Route path="/kontak.html" element={<Navigate to="/kontak" replace />} />

                  <Route
                    path="/dashboard/peserta"
                    element={
                      <ParticipantRoute>
                        <PesertaDashboardPage />
                      </ParticipantRoute>
                    }
                  />
                  <Route path="/dashboard/peserta.html" element={<Navigate to="/dashboard/peserta" replace />} />

                  <Route
                    path="/dashboard/admin"
                    element={
                      <AdminRoute>
                        <AdminDashboardPage />
                      </AdminRoute>
                    }
                  />
                  <Route path="/dashboard/admin.html" element={<Navigate to="/dashboard/admin" replace />} />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
              <Footer />
            </div>
          </BrowserRouter>
        </AuthProvider>
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
