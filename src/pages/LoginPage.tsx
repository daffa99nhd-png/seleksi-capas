import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Cloud, KeyRound, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFirebase } from '../context/FirebaseContext';
import { apiFetch } from '../lib/api';
import { WaveRedToWhite, WaveSoftRedToRed } from '../components/PaskibraVisuals';

export function LoginPage() {
  const { loginSuccess } = useAuth();
  const { firebaseUser, firebaseLoading, signInWithGoogle, signOutFirebase } = useFirebase();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Forgot Password state
  const [recoveryMethod, setRecoveryMethod] = useState<'identity' | 'code'>('identity');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [waOrtuLast4, setWaOrtuLast4] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetMsg, setResetMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{
        token: string;
        user: { id: number; role: 'participant'; nama_lengkap: string; nomor_registrasi: string; email: string };
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      loginSuccess(res.user, res.token);
      navigate('/dashboard/peserta');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal login.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetMsg('');
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({
          method: recoveryMethod,
          identifier: resetIdentifier,
          tanggal_lahir: tanggalLahir,
          wa_ortu_last4: waOrtuLast4,
          recovery_code: recoveryCode,
          new_password: newPassword,
        }),
      });
      setResetMsg(res.message);
      setMode('login');
      setIdentifier(resetIdentifier);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pemulihan password gagal.');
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
          <h1 className="text-2xl sm:text-3xl font-extrabold">Portal Login Peserta Paskibra</h1>
          <p className="text-sm text-red-100 mt-1">
            Kecamatan Gunung Sindur · Masuk menggunakan Nomor Registrasi atau NISN
          </p>
        </div>
        <div className="mt-6">
          <WaveRedToWhite />
        </div>
      </section>

      <section className="py-10 bg-white">
        <div className="max-w-md mx-auto px-4">
          <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] shadow-md p-6 sm:p-8 space-y-5">
            {error && (
              <div className="bg-[#FFF5F5] border border-[#D71920] text-[#D71920] rounded-lg p-3.5 flex items-start gap-2.5 text-xs sm:text-sm">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {resetMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg p-3.5 flex items-start gap-2.5 text-xs sm:text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{resetMsg}</span>
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Nomor Registrasi atau NISN
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="PPK-2026-0001 atau NISN"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password Anda"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setMode('forgot');
                    }}
                    className="font-semibold text-[#D71920] hover:underline"
                  >
                    Lupa Password?
                  </button>
                  <Link to="/admin/login" className="text-neutral-500 hover:text-[#D71920]">
                    Login Panitia / Admin
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#D71920] text-white font-bold text-sm rounded-lg hover:bg-[#A81117] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>{loading ? 'Memeriksa...' : 'Masuk ke Dashboard Peserta'}</span>
                </button>

                <div className="pt-3 border-t border-red-50 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-neutral-600">
                    <span>Belum memiliki akun peserta?</span>
                    <Link to="/pendaftaran" className="font-bold text-[#D71920] hover:underline">
                      Daftar Sekarang
                    </Link>
                  </div>

                  {firebaseUser ? (
                    <div className="bg-[#FFF5F5] border border-red-200 rounded-lg p-3 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-[#D71920] flex items-center gap-1.5">
                          <Cloud className="w-3.5 h-3.5 shrink-0" />
                          <span>Google Terhubung</span>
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
                          setError(err instanceof Error ? err.message : 'Gagal menghubungkan akun Google.');
                        }
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-red-200 text-[#D71920] font-semibold text-xs rounded-lg hover:bg-[#FFF5F5] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <Cloud className="w-4 h-4" />
                      <span>{firebaseLoading ? 'Menghubungkan...' : 'Hubungkan Akun Google (Cloud Sync)'}</span>
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#D71920] flex items-center gap-2">
                    <KeyRound className="w-4 h-4" />
                    <span>Pemulihan Password Aman</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setMode('login');
                    }}
                    className="text-xs font-semibold text-neutral-500 hover:text-[#D71920]"
                  >
                    Kembali Login
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#FFF5F5] rounded-lg border border-red-100">
                  <button
                    type="button"
                    onClick={() => setRecoveryMethod('identity')}
                    className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      recoveryMethod === 'identity' ? 'bg-[#D71920] text-white' : 'text-[#D71920]'
                    }`}
                  >
                    Verifikasi Data Diri
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecoveryMethod('code')}
                    className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      recoveryMethod === 'code' ? 'bg-[#D71920] text-white' : 'text-[#D71920]'
                    }`}
                  >
                    Kode dari Panitia
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Nomor Registrasi atau NISN
                  </label>
                  <input
                    type="text"
                    required
                    value={resetIdentifier}
                    onChange={(e) => setResetIdentifier(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                  />
                </div>

                {recoveryMethod === 'identity' ? (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Tanggal Lahir</label>
                      <input
                        type="date"
                        required
                        value={tanggalLahir}
                        onChange={(e) => setTanggalLahir(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                        4 Digit Akhir Nomor WhatsApp Orang Tua
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={4}
                        value={waOrtuLast4}
                        onChange={(e) => setWaOrtuLast4(e.target.value.replace(/\D/g, ''))}
                        placeholder="Contoh: 8910"
                        className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Kode Pemulihan Sekali Pakai dari Panitia
                    </label>
                    <input
                      type="text"
                      required
                      value={recoveryCode}
                      onChange={(e) => setRecoveryCode(e.target.value.toUpperCase())}
                      placeholder="GS-XXXXXX"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Password Baru (Minimal 6 karakter)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#D71920] text-white font-bold text-sm rounded-lg hover:bg-[#A81117] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <span>{loading ? 'Memproses...' : 'Simpan Password Baru'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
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
