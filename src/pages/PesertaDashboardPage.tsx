import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Cloud,
  CreditCard,
  FileEdit,
  LayoutDashboard,
  LogOut,
  Menu,
  Phone,
  Printer,
  RefreshCw,
  ShieldCheck,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFirebase } from '../context/FirebaseContext';
import { apiFetch } from '../lib/api';
import { ProtectedMedia } from '../components/ProtectedMedia';
import { KartuUjianPPK } from '../components/KartuUjianPPK';
import type {
  Announcement,
  DocumentItem,
  ParticipantProfile,
  SelectionScore,
  SelectionStage,
  SiteSettings,
} from '../types';

type TabKey =
  | 'dashboard'
  | 'profil'
  | 'data-pendaftaran'
  | 'kartu-ujian'
  | 'tahapan'
  | 'jadwal'
  | 'status'
  | 'pengumuman'
  | 'panitia';

interface ParticipantMeResponse {
  participant: ParticipantProfile;
  documents: DocumentItem[];
  scores: SelectionScore | null;
  stages: SelectionStage[];
  announcements: Announcement[];
  settings: SiteSettings;
}

const DOC_LABELS: Record<DocumentItem['doc_type'], string> = {
  foto_diri: 'Foto Diri (Seluruh Badan)',
  pas_foto: 'Pas Foto Resmi',
  kartu_pelajar: 'Kartu Pelajar',
  surat_izin_ortu: 'Surat Izin Orang Tua / Wali',
  surat_keterangan_sehat: 'Surat Keterangan Sehat',
};

export function PesertaDashboardPage() {
  const { logout, bootstrap } = useAuth();
  const {
    firebaseUser,
    authReady,
    firebaseLoading,
    cloudRegistration,
    signInWithGoogle,
    signOutFirebase,
    loadCloudRegistration,
    syncParticipantToCloud,
  } = useFirebase();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [data, setData] = useState<ParticipantMeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [toast, setToast] = useState('');

  // Editable form state
  const [editForm, setEditForm] = useState({
    nama_lengkap: '',
    alamat_lengkap: '',
    desa_kelurahan: '',
    no_whatsapp: '',
    email: '',
    kelas: '',
    alamat_sekolah: '',
    nama_pembimbing: '',
    no_whatsapp_ortu: '',
    alamat_ortu: '',
    tinggi_badan: '',
    berat_badan: '',
    riwayat_kesehatan: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiFetch<ParticipantMeResponse>('/api/participant/me');
      setData(res);
      setEditForm({
        nama_lengkap: res.participant.nama_lengkap,
        alamat_lengkap: res.participant.alamat_lengkap,
        desa_kelurahan: res.participant.desa_kelurahan,
        no_whatsapp: res.participant.no_whatsapp,
        email: res.participant.email,
        kelas: res.participant.kelas,
        alamat_sekolah: res.participant.alamat_sekolah,
        nama_pembimbing: res.participant.nama_pembimbing,
        no_whatsapp_ortu: res.participant.no_whatsapp_ortu,
        alamat_ortu: res.participant.alamat_ortu,
        tinggi_badan: String(res.participant.tinggi_badan),
        berat_badan: String(res.participant.berat_badan),
        riwayat_kesehatan: res.participant.riwayat_kesehatan || '',
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data peserta.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!authReady || !firebaseUser?.uid) return;
    void loadCloudRegistration().catch(() => {
      // Structured error logged in handleFirestoreError
    });
  }, [authReady, firebaseUser?.uid, loadCloudRegistration]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handleCloudSync = async () => {
    if (!data) return;
    setErrorMsg('');
    try {
      if (!firebaseUser) {
        await signInWithGoogle();
      }
      await syncParticipantToCloud(data.participant, data.scores);
      showToast('Ringkasan pendaftaran berhasil disinkronkan ke Cloud Firestore.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyinkronkan data ke Cloud Firestore.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEdit(true);
    setErrorMsg('');
    try {
      const res = await apiFetch<{ message: string }>('/api/participant/me', {
        method: 'PUT',
        body: JSON.stringify(editForm),
      });
      showToast(res.message);
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan perubahan.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleReuploadDoc = async (docType: DocumentItem['doc_type'], file: File | null) => {
    if (!file) return;
    setUploadingDoc(docType);
    setErrorMsg('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch<{ message: string }>(`/api/participant/documents/${docType}`, {
        method: 'PUT',
        body: fd,
      });
      showToast(res.message);
      await loadData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui dokumen.');
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // 9 required sidebar menu items + Kartu Ujian PPK quick access inside Dashboard/Data Pendaftaran & menu
  const menuItems: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'profil', label: 'Profil Saya', icon: User },
    { key: 'data-pendaftaran', label: 'Data Pendaftaran', icon: FileEdit },
    { key: 'kartu-ujian', label: 'Kartu Ujian PPK', icon: CreditCard },
    { key: 'tahapan', label: 'Tahapan Seleksi', icon: ClipboardList },
    { key: 'jadwal', label: 'Jadwal Seleksi', icon: Calendar },
    { key: 'status', label: 'Status Seleksi', icon: ShieldCheck },
    { key: 'pengumuman', label: 'Pengumuman', icon: Bell },
    { key: 'panitia', label: 'Informasi Panitia', icon: Phone },
  ];

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-white flex items-center justify-center text-sm font-semibold text-[#D71920]">
        Memuat Dashboard Peserta Paskibra...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-[#D71920] mx-auto" />
        <p className="text-sm text-neutral-700">{errorMsg || 'Data peserta tidak ditemukan.'}</p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="px-5 py-2.5 bg-[#D71920] text-white text-sm font-semibold rounded-lg"
        >
          Kembali ke Login
        </button>
      </div>
    );
  }

  const { participant, documents, scores, stages, announcements, settings } = data;
  const pasFoto = documents.find((d) => d.doc_type === 'pas_foto');
  const canEdit = settings.status_pendaftaran_portal !== 'DITUTUP' && participant.berkas_dikunci !== 1;
  const villages = bootstrap?.villages || [];

  const stageProgressList = [
    {
      label: 'Tahap 1: Administrasi (Berkas & Data)',
      status:
        participant.status_verifikasi_berkas === 'TERVERIFIKASI'
          ? 'LOLOS'
          : participant.status_verifikasi_berkas === 'DITOLAK'
            ? 'TIDAK_LOLOS'
            : 'BELUM',
    },
    { label: 'Tahap 2: Tes Tulis', status: scores?.twk_status || 'BELUM' },
    { label: 'Tahap 3: Parade', status: scores?.parade_status || 'BELUM' },
    { label: 'Tahap 4: PBB', status: scores?.pbb_status || 'BELUM' },
    { label: 'Tahap 5: Samapta', status: scores?.jasmani_status || 'BELUM' },
    { label: 'Tahap 6: Wawancara', status: scores?.wawancara_status || 'BELUM' },
  ];

  const completedCount = stageProgressList.filter((s) => s.status !== 'BELUM').length;
  const nextStage = stages[Math.min(completedCount, Math.max(0, stages.length - 1))] || stages[0];
  const rawWa = (settings.sekretariat_whatsapp || '').replace(/[^0-9]/g, '');
  const waHref = rawWa ? `https://wa.me/${rawWa.startsWith('0') ? '62' + rawWa.slice(1) : rawWa}` : '';

  return (
    <div className="min-h-screen bg-[#FFF5F5]/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Mobile Header Trigger */}
          <div className="w-full lg:hidden flex items-center justify-between bg-white border border-red-100 rounded-xl px-4 py-3 shadow-xs no-print">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-12-06_at_20.53.03_b4f40c26.jpeg"
                alt="Logo Purna Paskibra Kecamatan Gunung Sindur"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0 shadow-xs"
              />
              <div>
                <p className="text-xs font-bold text-[#D71920] leading-tight">{participant.nama_lengkap}</p>
                <p className="text-[11px] font-mono text-neutral-500">{participant.nomor_registrasi}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen((p) => !p)}
              className="p-2 rounded-lg text-[#D71920] hover:bg-red-50"
              aria-label="Toggle Menu Dashboard"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* SIDEBAR MERAH PUTIH */}
          <aside
            className={`${
              sidebarOpen ? 'block' : 'hidden'
            } lg:block w-full lg:w-72 shrink-0 bg-white border border-red-100 rounded-2xl shadow-sm overflow-hidden no-print`}
          >
            {/* Header Merah Sidebar */}
            <div className="bg-gradient-to-br from-[#D71920] to-[#A81117] text-white p-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-14 rounded-lg overflow-hidden bg-white border border-white/60 shrink-0">
                  {pasFoto ? (
                    <ProtectedMedia
                      docId={pasFoto.id}
                      mimeType={pasFoto.mime_type}
                      alt={participant.nama_lengkap}
                      className="w-full h-full object-cover"
                      isCardPhoto
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#D71920]">
                      <User className="w-5 h-5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-red-100">Peserta Terdaftar</p>
                  <p className="text-sm font-bold text-white truncate">{participant.nama_lengkap}</p>
                  <p className="text-[11px] font-mono text-red-50 mt-0.5 tabular-nums">
                    {participant.nomor_registrasi}
                  </p>
                </div>
              </div>
            </div>

            <nav className="p-3 space-y-1" aria-label="Menu Dashboard Peserta">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.key);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#D71920] text-white shadow-xs'
                        : 'text-neutral-700 hover:bg-[#FFF5F5] hover:text-[#D71920]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}

              <div className="pt-2 mt-2 border-t border-red-100">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#D71920] hover:bg-[#FFF5F5] transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Logout</span>
                </button>
              </div>
            </nav>
          </aside>

          {/* MAIN VIEWPORT */}
          <main className="flex-1 min-w-0 w-full space-y-5">
            {toast && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 flex items-center gap-2 text-sm font-medium no-print">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{toast}</span>
              </div>
            )}

            {errorMsg && (
              <div className="bg-[#FFF5F5] border border-[#D71920] text-[#D71920] rounded-xl px-4 py-3 flex items-center gap-2 text-sm font-medium no-print">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* TAB 1: DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-[#D71920] to-[#B01218] text-white rounded-2xl p-6 sm:p-7 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-red-100">
                      Portal Peserta Seleksi Paskibra
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-extrabold">
                      Selamat datang, {participant.nama_lengkap}
                    </h1>
                    <p className="text-sm text-red-50">
                      No. Registrasi / Kartu Ujian:{' '}
                      <span className="font-mono font-bold text-white tabular-nums">
                        {participant.nomor_registrasi}
                      </span>{' '}
                      · {participant.nama_sekolah}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('kartu-ujian')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-white text-[#D71920] font-bold text-sm rounded-xl hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Cetak Kartu Ujian PPK</span>
                  </button>
                </div>

                {/* 4 KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white rounded-xl border border-red-100 border-t-2 border-t-[#D71920] p-4 shadow-xs">
                    <p className="text-xs font-semibold text-neutral-500">Status Berkas</p>
                    <p className="text-lg font-extrabold text-[#D71920] mt-1">
                      {participant.status_verifikasi_berkas}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      {participant.catatan_verifikasi || 'Menunggu pemeriksaan panitia'}
                    </p>
                  </div>

                  <div className="bg-white rounded-xl border border-red-100 border-t-2 border-t-[#D71920] p-4 shadow-xs">
                    <p className="text-xs font-semibold text-neutral-500">Progres Tahapan</p>
                    <p className="text-lg font-extrabold text-neutral-900 font-mono tabular-nums mt-1">
                      {completedCount} / {stages.length || 6} Tahap
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">Rangkaian seleksi kecamatan</p>
                  </div>

                  <div className="bg-white rounded-xl border border-red-100 border-t-2 border-t-[#D71920] p-4 shadow-xs">
                    <p className="text-xs font-semibold text-neutral-500">Tahap Berikutnya</p>
                    <p className="text-sm font-bold text-neutral-900 mt-1 leading-snug">
                      {nextStage?.judul || 'Tahap 1'}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">{nextStage?.jadwal_tanggal}</p>
                  </div>

                  <div className="bg-white rounded-xl border border-red-100 border-t-2 border-t-[#D71920] p-4 shadow-xs">
                    <p className="text-xs font-semibold text-neutral-500">Hasil Akhir Seleksi</p>
                    <p className="text-lg font-extrabold text-[#D71920] mt-1">
                      {settings.hasil_diumumkan === 'true'
                        ? (scores?.status_akhir || 'MENUNGGU_HASIL').replaceAll('_', ' ')
                        : 'MENUNGGU HASIL'}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      {settings.hasil_diumumkan === 'true' ? 'Telah diumumkan' : 'Belum diumumkan resmi'}
                    </p>
                  </div>
                </div>

                {/* Progress Bar & Notifikasi */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 bg-white rounded-2xl border border-red-100 p-6 shadow-xs space-y-4">
                    <h2 className="text-base font-bold text-[#D71920]">Progress Tahapan Seleksi</h2>
                    <div className="space-y-3">
                      {stageProgressList.map((item) => (
                        <div
                          key={item.label}
                          className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#FFF5F5]/60 border border-red-100"
                        >
                          <span className="text-sm font-semibold text-neutral-800">{item.label}</span>
                          <span
                            className={`text-xs font-bold font-mono ${
                              item.status === 'LOLOS'
                                ? 'text-emerald-700'
                                : item.status === 'TIDAK_LOLOS'
                                  ? 'text-[#D71920]'
                                  : 'text-amber-700'
                            }`}
                          >
                            {item.status.replaceAll('_', ' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-5 bg-white rounded-2xl border border-red-100 p-6 shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-bold text-[#D71920]">Notifikasi & Berita Panitia</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('pengumuman')}
                        className="text-xs font-semibold text-[#D71920] hover:underline"
                      >
                        Lihat Semua
                      </button>
                    </div>
                    <div className="space-y-3">
                      {announcements.slice(0, 3).map((ann) => (
                        <div key={ann.id} className="p-3.5 rounded-xl border border-red-100 bg-white space-y-1">
                          <p className="text-[11px] font-mono text-neutral-500">
                            {ann.kategori} · {ann.tanggal_publish}
                          </p>
                          <p className="text-sm font-bold text-neutral-900 leading-snug">{ann.judul}</p>
                          <p className="text-xs text-neutral-600 line-clamp-2">{ann.ringkasan}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PROFIL SAYA */}
            {activeTab === 'profil' && (
              <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] p-6 sm:p-7 shadow-xs space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-red-100 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#D71920]">Profil Lengkap Peserta</h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Data diri, sekolah, orang tua, dan keterangan kesehatan awal Anda.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('kartu-ujian')}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#D71920] text-white text-xs font-bold rounded-lg hover:bg-[#A81117]"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Buka Kartu Ujian PPK</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#D71920]">Identitas Pribadi</h3>
                    <dl className="space-y-2">
                      <div>
                        <dt className="text-xs text-neutral-500">Nomor Registrasi / Kartu Ujian</dt>
                        <dd className="font-mono font-bold text-[#D71920]">{participant.nomor_registrasi}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-neutral-500">Nama Lengkap</dt>
                        <dd className="font-semibold text-neutral-900">{participant.nama_lengkap}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-neutral-500">NISN / NIK</dt>
                        <dd className="font-mono text-neutral-800">
                          {participant.nisn} · {participant.nik}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-neutral-500">Tempat, Tanggal Lahir</dt>
                        <dd className="text-neutral-800">
                          {participant.tempat_lahir}, {participant.tanggal_lahir}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-neutral-500">Jenis Kelamin & Agama</dt>
                        <dd className="text-neutral-800">
                          {participant.jenis_kelamin} · {participant.agama}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-neutral-500">Alamat & Desa</dt>
                        <dd className="text-neutral-800">
                          {participant.alamat_lengkap}, Desa {participant.desa_kelurahan}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-neutral-500">WhatsApp & Email</dt>
                        <dd className="text-neutral-800">
                          {participant.no_whatsapp} · {participant.email}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="space-y-5">
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#D71920]">Sekolah & Orang Tua</h3>
                      <p className="font-bold text-neutral-900">
                        {participant.nama_sekolah} (Kelas {participant.kelas})
                      </p>
                      <p className="text-xs text-neutral-600">{participant.alamat_sekolah}</p>
                      <p className="text-xs text-neutral-700">Pembina: {participant.nama_pembimbing}</p>
                      <p className="text-xs text-neutral-700 pt-1">
                        Orang Tua: {participant.nama_ayah} & {participant.nama_ibu} ({participant.no_whatsapp_ortu})
                      </p>
                    </div>

                    <div className="space-y-2 bg-[#FFF5F5] border border-red-100 rounded-xl p-4">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#D71920]">
                        Catatan Kesehatan Awal (Privat)
                      </h3>
                      <p className="text-xs text-neutral-800">
                        Tinggi / Berat: <strong>{participant.tinggi_badan} cm</strong> /{' '}
                        <strong>{participant.berat_badan} kg</strong>
                      </p>
                      <p className="text-xs text-neutral-800">
                        Gangguan Penglihatan: {participant.gangguan_penglihatan} · Kacamata:{' '}
                        {participant.menggunakan_kacamata}
                      </p>
                      <p className="text-xs text-neutral-700">
                        Riwayat: {participant.riwayat_kesehatan || 'Tidak ada catatan'}
                      </p>
                    </div>

                    <div className="space-y-3 bg-white border border-red-200 rounded-xl p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#D71920] flex items-center gap-1.5">
                          <Cloud className="w-4 h-4" />
                          <span>Cadangan Cloud Firestore</span>
                        </h3>
                        {firebaseUser && (
                          <button
                            type="button"
                            onClick={() => signOutFirebase()}
                            disabled={firebaseLoading}
                            className="text-[11px] font-semibold text-neutral-500 hover:text-[#D71920] cursor-pointer"
                          >
                            Putus Google
                          </button>
                        )}
                      </div>
                      {firebaseUser ? (
                        <div className="space-y-2 text-xs text-neutral-700">
                          <p>
                            Akun Google terhubung: <strong className="text-neutral-900">{firebaseUser.email}</strong>
                          </p>
                          {cloudRegistration && (
                            <p className="text-emerald-700 font-medium">
                              Tersimpan di Cloud ({cloudRegistration.nomorRegistrasi} · {cloudRegistration.namaSekolah})
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={handleCloudSync}
                            disabled={firebaseLoading}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#D71920] text-white font-bold rounded-lg hover:bg-[#A81117] disabled:opacity-60 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>{firebaseLoading ? 'Menyinkronkan...' : 'Sinkronkan ke Cloud Firestore'}</span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2 text-xs text-neutral-600">
                          <p>Hubungkan akun Google Anda untuk menyimpan salinan profil pendaftaran di Cloud Firestore.</p>
                          <button
                            type="button"
                            onClick={handleCloudSync}
                            disabled={firebaseLoading}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-red-200 text-[#D71920] font-bold rounded-lg hover:bg-[#FFF5F5] disabled:opacity-60 cursor-pointer"
                          >
                            <Cloud className="w-3.5 h-3.5" />
                            <span>{firebaseLoading ? 'Menghubungkan...' : 'Hubungkan Google & Sinkronkan'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: DATA PENDAFTARAN (EDIT & RE-UPLOAD) */}
            {activeTab === 'data-pendaftaran' && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-[#D71920]">Perbarui Data Pendaftaran</h2>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Batas waktu perubahan data: {settings.batas_edit_peserta}.{' '}
                        {!canEdit && 'Data sudah dikunci oleh panitia atau pendaftaran telah ditutup.'}
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 mb-1">Nama Lengkap</label>
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={editForm.nama_lengkap}
                          onChange={(e) => setEditForm({ ...editForm, nama_lengkap: e.target.value })}
                          className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg disabled:bg-neutral-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 mb-1">Desa / Kelurahan</label>
                        <select
                          disabled={!canEdit}
                          value={editForm.desa_kelurahan}
                          onChange={(e) => setEditForm({ ...editForm, desa_kelurahan: e.target.value })}
                          className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg bg-white disabled:bg-neutral-100"
                        >
                          {villages.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 mb-1">No. WhatsApp</label>
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={editForm.no_whatsapp}
                          onChange={(e) => setEditForm({ ...editForm, no_whatsapp: e.target.value })}
                          className="w-full px-3.5 py-2 text-sm font-mono border border-neutral-300 rounded-lg disabled:bg-neutral-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 mb-1">Email</label>
                        <input
                          type="email"
                          disabled={!canEdit}
                          value={editForm.email}
                          onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                          className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg disabled:bg-neutral-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 mb-1">Kelas</label>
                        <select
                          disabled={!canEdit}
                          value={editForm.kelas}
                          onChange={(e) => setEditForm({ ...editForm, kelas: e.target.value })}
                          className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg bg-white disabled:bg-neutral-100"
                        >
                          <option value="X">X</option>
                          <option value="XI">XI</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 mb-1">Guru Pembimbing</label>
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={editForm.nama_pembimbing}
                          onChange={(e) => setEditForm({ ...editForm, nama_pembimbing: e.target.value })}
                          className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg disabled:bg-neutral-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 mb-1">Tinggi Badan (cm)</label>
                        <input
                          type="number"
                          disabled={!canEdit}
                          value={editForm.tinggi_badan}
                          onChange={(e) => setEditForm({ ...editForm, tinggi_badan: e.target.value })}
                          className="w-full px-3.5 py-2 text-sm font-mono border border-neutral-300 rounded-lg disabled:bg-neutral-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-neutral-700 mb-1">Berat Badan (kg)</label>
                        <input
                          type="number"
                          disabled={!canEdit}
                          value={editForm.berat_badan}
                          onChange={(e) => setEditForm({ ...editForm, berat_badan: e.target.value })}
                          className="w-full px-3.5 py-2 text-sm font-mono border border-neutral-300 rounded-lg disabled:bg-neutral-100"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-neutral-700 mb-1">Alamat Lengkap</label>
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={editForm.alamat_lengkap}
                          onChange={(e) => setEditForm({ ...editForm, alamat_lengkap: e.target.value })}
                          className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg disabled:bg-neutral-100"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-neutral-700 mb-1">Riwayat Kesehatan</label>
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={editForm.riwayat_kesehatan}
                          onChange={(e) => setEditForm({ ...editForm, riwayat_kesehatan: e.target.value })}
                          className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg disabled:bg-neutral-100"
                        />
                      </div>
                    </div>

                    {canEdit && (
                      <button
                        type="submit"
                        disabled={savingEdit}
                        className="px-6 py-2.5 bg-[#D71920] text-white text-sm font-bold rounded-lg hover:bg-[#A81117] disabled:opacity-60 cursor-pointer"
                      >
                        {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan Data'}
                      </button>
                    )}
                  </form>
                </div>

                {/* Dokumen Terunggah */}
                <div className="bg-white rounded-2xl border border-red-100 p-6 sm:p-7 shadow-xs space-y-4">
                  <h3 className="text-lg font-bold text-[#D71920]">Berkas Persyaratan Terunggah</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {documents.map((doc) => (
                      <div key={doc.id} className="border border-red-100 rounded-xl p-4 space-y-3 bg-[#FFF5F5]/30">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-neutral-900">{DOC_LABELS[doc.doc_type]}</p>
                            <p className="text-xs text-neutral-500 truncate max-w-[220px]">{doc.original_name}</p>
                          </div>
                          <span
                            className={`text-[11px] font-bold font-mono ${
                              doc.status === 'TERVERIFIKASI'
                                ? 'text-emerald-700'
                                : doc.status === 'PERLU_PERBAIKAN'
                                  ? 'text-[#D71920]'
                                  : 'text-amber-700'
                            }`}
                          >
                            {doc.status}
                          </span>
                        </div>

                        {doc.catatan && (
                          <p className="text-xs text-[#D71920] bg-white border border-red-200 rounded p-2">
                            Catatan Panitia: {doc.catatan}
                          </p>
                        )}

                        <div className="h-40 rounded-lg overflow-hidden border border-red-100 bg-white">
                          <ProtectedMedia
                            docId={doc.id}
                            mimeType={doc.mime_type}
                            alt={DOC_LABELS[doc.doc_type]}
                            className="w-full h-full object-contain"
                          />
                        </div>

                        {canEdit && (
                          <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-red-200 rounded-lg text-xs font-semibold text-[#D71920] hover:bg-red-50 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{uploadingDoc === doc.doc_type ? 'Mengunggah...' : 'Unggah Ulang Berkas'}</span>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,.pdf"
                              className="sr-only"
                              onChange={(e) => handleReuploadDoc(doc.doc_type, e.target.files?.[0] || null)}
                            />
                          </label>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: KARTU UJIAN PPK */}
            {activeTab === 'kartu-ujian' && (
              <KartuUjianPPK participant={participant} documents={documents} scores={scores} stages={stages} />
            )}

            {/* TAB 5: TAHAPAN SELEKSI */}
            {activeTab === 'tahapan' && (
              <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] p-6 sm:p-7 shadow-xs space-y-5">
                <h2 className="text-xl font-bold text-[#D71920]">Tahapan Seleksi Calon Paskibra</h2>
                <div className="space-y-4">
                  {stages.map((stage) => (
                    <div key={stage.id} className="border border-red-100 rounded-xl p-5 bg-[#FFF5F5]/40 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold font-mono text-[#D71920]">{stage.subjudul}</span>
                        <span className="text-xs text-neutral-600">{stage.jadwal_tanggal}</span>
                      </div>
                      <h3 className="text-base font-bold text-neutral-900">{stage.judul}</h3>
                      <p className="text-xs text-neutral-600">Lokasi: {stage.lokasi}</p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                        {stage.materi.map((m, i) => (
                          <li key={i} className="text-xs text-neutral-700 flex items-start gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#D71920] shrink-0 mt-0.5" />
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 6: JADWAL SELEKSI */}
            {activeTab === 'jadwal' && (
              <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] p-6 sm:p-7 shadow-xs space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-[#D71920]">Jadwal & Lokasi Seleksi Anda</h2>
                  <p className="text-xs text-neutral-600 mt-1">
                    Penempatan lokasi peserta: <strong>{scores?.lokasi_ujian || 'Aula Kecamatan Gunung Sindur'}</strong>{' '}
                    · Ruang: <strong>{scores?.ruang_ujian || 'Ditentukan Panitia'}</strong>
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#FFF5F5] border-b border-red-100 text-xs font-bold text-[#D71920] uppercase">
                        <th className="py-3 px-4">Tahap</th>
                        <th className="py-3 px-4">Kegiatan Seleksi</th>
                        <th className="py-3 px-4">Jadwal</th>
                        <th className="py-3 px-4">Lokasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-red-50">
                      {stages.map((s) => (
                        <tr key={s.id}>
                          <td className="py-3 px-4 font-mono font-bold text-[#D71920] whitespace-nowrap">{s.subjudul}</td>
                          <td className="py-3 px-4 font-semibold text-neutral-900">{s.judul}</td>
                          <td className="py-3 px-4 text-neutral-700">{s.jadwal_tanggal}</td>
                          <td className="py-3 px-4 text-neutral-600">{s.lokasi}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 7: STATUS SELEKSI */}
            {activeTab === 'status' && (
              <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] p-6 sm:p-7 shadow-xs space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-red-100 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#D71920]">Status & Hasil Penilaian Per Tahapan</h2>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Catatan pemeriksaan hanya dapat dilihat pada akun pribadi Anda dan panitia berwenang.
                    </p>
                  </div>
                  <div className="bg-[#FFF5F5] border border-red-200 rounded-xl px-4 py-2 text-right">
                    <p className="text-[11px] text-neutral-500 uppercase font-semibold">Status Akhir</p>
                    <p className="text-base font-extrabold text-[#D71920]">
                      {(scores?.status_akhir || 'MENUNGGU_HASIL').replaceAll('_', ' ')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-red-100 rounded-xl p-4 space-y-1.5">
                    <p className="text-xs font-bold text-[#D71920] uppercase">
                      1. Seleksi Administrasi (Berkas & Data)
                    </p>
                    <p className="text-sm font-bold text-neutral-900">
                      Status Berkas: {participant.status_verifikasi_berkas}
                    </p>
                    <p className="text-xs text-neutral-600">
                      {participant.catatan_verifikasi || 'Kelengkapan biodata dan dokumen persyaratan pendaftaran.'}
                    </p>
                  </div>

                  <div className="border border-red-100 rounded-xl p-4 space-y-1.5">
                    <p className="text-xs font-bold text-[#D71920] uppercase">2. Tes Tulis</p>
                    <p className="text-sm font-bold text-neutral-900">
                      Status: {scores?.twk_status || 'BELUM'}{' '}
                      {scores?.twk_nilai != null && `(Nilai: ${scores.twk_nilai})`}
                    </p>
                    <p className="text-xs text-neutral-700">
                      Kepribadian: {scores?.kepribadian_status || 'BELUM'}{' '}
                      {scores?.kepribadian_nilai != null && `(Nilai: ${scores.kepribadian_nilai})`}
                    </p>
                    {scores?.twk_catatan && <p className="text-xs text-neutral-600">Catatan: {scores.twk_catatan}</p>}
                  </div>

                  <div className="border border-red-100 rounded-xl p-4 space-y-1.5">
                    <p className="text-xs font-bold text-[#D71920] uppercase">3. Seleksi Parade</p>
                    <p className="text-sm font-bold text-neutral-900">
                      Status: {scores?.parade_status || 'BELUM'}{' '}
                      {scores?.parade_nilai != null && `(Nilai: ${scores.parade_nilai})`}
                    </p>
                    <p className="text-xs text-neutral-600">
                      {scores?.kesehatan_tinggi ? `Tinggi ${scores.kesehatan_tinggi} cm · ` : ''}
                      {scores?.kesehatan_berat
                        ? `Berat ${scores.kesehatan_berat} kg`
                        : 'Pemeriksaan postur, tinggi/berat badan, dan penampilan'}
                    </p>
                    {scores?.parade_catatan && (
                      <p className="text-xs text-neutral-600">Catatan: {scores.parade_catatan}</p>
                    )}
                  </div>

                  <div className="border border-red-100 rounded-xl p-4 space-y-1.5">
                    <p className="text-xs font-bold text-[#D71920] uppercase">4. Seleksi PBB (Peraturan Baris-Berbaris)</p>
                    <p className="text-sm font-bold text-neutral-900">
                      Status: {scores?.pbb_status || 'BELUM'}{' '}
                      {scores?.pbb_nilai != null && `(Nilai: ${scores.pbb_nilai})`}
                    </p>
                    {scores?.pbb_catatan && <p className="text-xs text-neutral-600">Catatan: {scores.pbb_catatan}</p>}
                  </div>

                  <div className="border border-red-100 rounded-xl p-4 space-y-1.5">
                    <p className="text-xs font-bold text-[#D71920] uppercase">5. Seleksi Samapta</p>
                    <p className="text-sm font-bold text-neutral-900">
                      Status: {scores?.jasmani_status || 'BELUM'}{' '}
                      {scores?.jasmani_nilai != null && `(Nilai: ${scores.jasmani_nilai})`}
                    </p>
                    <p className="text-xs text-neutral-600">
                      Push Up: {scores?.jasmani_pushup ?? '-'} · Sit Up: {scores?.jasmani_situp ?? '-'} · Lari:{' '}
                      {scores?.jasmani_lari || '-'}
                    </p>
                    {scores?.jasmani_catatan && (
                      <p className="text-xs text-neutral-600">Catatan: {scores.jasmani_catatan}</p>
                    )}
                  </div>

                  <div className="border border-red-100 rounded-xl p-4 space-y-1.5">
                    <p className="text-xs font-bold text-[#D71920] uppercase">6. Seleksi Wawancara</p>
                    <p className="text-sm font-bold text-neutral-900">
                      Status: {scores?.wawancara_status || 'BELUM'}{' '}
                      {scores?.wawancara_nilai != null && `(Nilai: ${scores.wawancara_nilai})`}
                    </p>
                    {scores?.wawancara_catatan && (
                      <p className="text-xs text-neutral-600">Catatan: {scores.wawancara_catatan}</p>
                    )}
                  </div>
                </div>

                {scores?.pesan_panitia && (
                  <div className="bg-[#FFF5F5] border border-red-200 rounded-xl p-4 text-sm text-neutral-800">
                    <p className="text-xs font-bold text-[#D71920] uppercase mb-1">Pesan Resmi Panitia</p>
                    <p>{scores.pesan_panitia}</p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 8: PENGUMUMAN */}
            {activeTab === 'pengumuman' && (
              <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] p-6 sm:p-7 shadow-xs space-y-5">
                <h2 className="text-xl font-bold text-[#D71920]">Pengumuman Resmi Panitia</h2>
                <div className="space-y-4">
                  {announcements.map((ann) => (
                    <article key={ann.id} className="border border-red-100 rounded-xl p-5 space-y-2">
                      <p className="text-xs font-mono text-[#D71920]">
                        {ann.kategori} · {ann.tanggal_publish}
                      </p>
                      <h3 className="text-base font-bold text-neutral-900">{ann.judul}</h3>
                      <p className="text-sm text-neutral-700 whitespace-pre-line leading-relaxed">{ann.isi}</p>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 9: INFORMASI PANITIA */}
            {activeTab === 'panitia' && (
              <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] p-6 sm:p-7 shadow-xs space-y-4">
                <h2 className="text-xl font-bold text-[#D71920]">Informasi Sekretariat Panitia</h2>
                <div className="space-y-2 text-sm text-neutral-700">
                  <p className="font-bold text-neutral-900">{settings.sekretariat_nama}</p>
                  <p>{settings.sekretariat_wilayah}</p>
                  <p>Alamat: {settings.sekretariat_alamat}</p>
                  <p>WhatsApp: {settings.sekretariat_whatsapp || 'Belum diatur'}</p>
                  <p>Email: {settings.sekretariat_email || 'Belum diatur'}</p>
                  <p>Jam Pelayanan: {settings.sekretariat_jam}</p>
                </div>
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D71920] text-white text-sm font-bold rounded-lg hover:bg-[#A81117]"
                  >
                    <span>Hubungi Panitia via WhatsApp</span>
                  </a>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
