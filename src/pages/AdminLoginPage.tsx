import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Cloud, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFirebase } from '../context/FirebaseContext';
import { apiFetch } from '../lib/api';
import { WaveRedToWhite, WaveSoftRedToRed } from '../components/PaskibraVisuals';

export function AdminLoginPage() {
  const { loginSuccess } = useAuth();
  const { firebaseUser, isFirebaseAdmin, firebaseLoading, signInWithGoogle, signOutFirebase } = useFirebase();
  const navigate = useNavigate();

  const [needsSetup, setNeedsSetup] = useState(false);
  const [envManaged, setEnvManaged] = useState(false);
  const [checking, setChecking] = useState(true);

  const [nama, setNama] = useState('Panitia Paskibra Gunung Sindur');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch<{ needsSetup: boolean; envManaged: boolean }>('/api/admin/status')
      .then((res) => {
        if (!active) return;
        setNeedsSetup(res.needsSetup);
        setEnvManaged(res.envManaged);
      })
      .catch(() => {
        // ignore
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (needsSetup) {
        const res = await apiFetch<{
          token: string;
          user: { id: number; role: 'admin'; nama: string; email: string };
        }>('/api/admin/setup', {
          method: 'POST',
          body: JSON.stringify({ nama, email, password }),
        });
        loginSuccess(res.user, res.token);
        navigate('/dashboard/admin');
      } else {
        const res = await apiFetch<{
          token: string;
          user: { id: number; role: 'admin'; nama: string; email: string };
        }>('/api/admin/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        loginSuccess(res.user, res.token);
        navigate('/dashboard/admin');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Autentikasi administrator gagal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white">
      <section className="bg-gradient-to-br from-[#D71920] to-[#A81117] text-white pt-10 pb-8">
        <div className="max-w-xl mx-auto px-4 text-center">
          <div className="inline-flex bg-white p-1.5 rounded-full shadow-sm mb-3 overflow-hidden items-center justify-center">
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-12-06_at_20.53.03_b4f40c26.jpeg"
              alt="Logo Purna Paskibra Kecamatan Gunung Sindur"
              referrerPolicy="no-referrer"
              className="w-11 h-11 object-cover rounded-full"
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            {needsSetup ? 'Aktivasi Administrator Panitia' : 'Portal Login Administrator'}
          </h1>
          <p className="text-sm text-red-100 mt-1">
            Panitia Seleksi Calon Paskibra · Kecamatan Gunung Sindur, Kabupaten Bogor
          </p>
        </div>
        <div className="mt-6">
          <WaveRedToWhite />
        </div>
      </section>

      <section className="py-10 bg-white">
        <div className="max-w-md mx-auto px-4">
          <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] shadow-md p-6 sm:p-8 space-y-5">
            {checking ? (
              <p className="text-center text-sm text-neutral-500 py-8">Memeriksa status akses panitia...</p>
            ) : (
              <>
                {needsSetup && (
                  <div className="bg-[#FFF5F5] border border-red-200 rounded-xl p-4 text-xs text-neutral-700 leading-relaxed space-y-1">
                    <p className="font-bold text-[#D71920] flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4" />
                      <span>Pengaturan Akun Panitia Pertama Kali</span>
                    </p>
                    <p>
                      Belum ada akun administrator terdaftar. Buat akun panitia resmi di bawah ini untuk mengelola
                      pendaftaran, verifikasi dokumen, dan penilaian seleksi.
                    </p>
                  </div>
                )}

                {error && (
                  <div className="bg-[#FFF5F5] border border-[#D71920] text-[#D71920] rounded-lg p-3.5 flex items-start gap-2.5 text-xs sm:text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {needsSetup && (
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                        Nama Panitia / Koordinator
                      </label>
                      <input
                        type="text"
                        required
                        value={nama}
                        onChange={(e) => setNama(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Email Resmi Panitia
                    </label>
                    <input
                      type="email"
                      required={!envManaged || needsSetup}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="panitia@paskibragunungsindur.id"
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      {needsSetup ? 'Buat Password Admin (Minimal 8 karakter)' : 'Password Panitia'}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={needsSetup ? 8 : 1}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi administrator"
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#D71920] text-white font-bold text-sm rounded-lg hover:bg-[#A81117] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {loading
                        ? 'Memproses...'
                        : needsSetup
                          ? 'Aktifkan & Masuk Dashboard Admin'
                          : 'Masuk Dashboard Administrator'}
                    </span>
                  </button>
                </form>

                <div className="pt-3 border-t border-red-50 space-y-3">
                  {firebaseUser ? (
                    <div className="bg-[#FFF5F5] border border-red-200 rounded-lg p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-[#D71920] flex items-center gap-1.5">
                          <Cloud className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {isFirebaseAdmin ? 'Google Admin Terverifikasi' : 'Google Terhubung (Non-Admin)'}
                          </span>
                        </p>
                        <p className="text-neutral-600 truncate">{firebaseUser.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => signOutFirebase()}
                        disabled={firebaseLoading}
                        className="px-2.5 py-1 bg-white border border-red-200 text-[#D71920] font-semibold rounded-md hover:bg-red-50 shrink-0 cursor-pointer"
                      >
                        Putus
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={firebaseLoading}
                      onClick={async () => {
                        setError('');
                        try {
                          await signInWithGoogle();
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'Gagal menghubungkan akun Google panitia.');
                        }
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-red-200 text-[#D71920] font-semibold text-xs rounded-lg hover:bg-[#FFF5F5] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <Cloud className="w-4 h-4" />
                      <span>{firebaseLoading ? 'Menghubungkan...' : 'Hubungkan Akun Google Panitia (Firebase)'}</span>
                    </button>
                  )}

                  <div className="text-center">
                    <Link to="/login" className="text-xs font-semibold text-[#D71920] hover:underline">
                      Kembali ke Login Peserta Seleksi
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="bg-[#FFF5F5]">
        <WaveSoftRedToRed />
      </div>
    </div>
  );
}
