import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  Eye,
  ImagePlus,
  KeyRound,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BOOTSTRAP_ADMIN_EMAIL, useFirebase } from '../context/FirebaseContext';
import { apiFetch } from '../lib/api';
import { ProtectedMedia } from '../components/ProtectedMedia';
import type {
  Announcement,
  DocumentItem,
  GalleryItem,
  ParticipantProfile,
  SelectionScore,
  SelectionStage,
  SiteSettings,
} from '../types';

type AdminTab = 'statistik' | 'peserta' | 'seleksi' | 'pengumuman' | 'pengaturan';

type AdminParticipantRow = ParticipantProfile & SelectionScore & {
  documents: DocumentItem[];
};

interface AdminStats {
  summary: {
    totalPendaftar: number;
    terverifikasi: number;
    mengikutiSeleksi: number;
    lolos: number;
    tidakLolos: number;
    menungguHasil: number;
  };
  bySchool: Array<{ sekolah: string; jumlah: number }>;
  byVerification: Array<{ status: string; jumlah: number }>;
}

const DOC_LABELS: Record<DocumentItem['doc_type'], string> = {
  foto_diri: 'Foto Diri',
  pas_foto: 'Pas Foto',
  kartu_pelajar: 'Kartu Pelajar',
  surat_izin_ortu: 'Surat Izin Ortu',
  surat_keterangan_sehat: 'Surat Sehat',
};

export function AdminDashboardPage() {
  const { user, bootstrap, refreshBootstrap, loginSuccess, logout } = useAuth();
  const {
    firebaseUser,
    isFirebaseAdmin,
    firebaseLoading,
    signInWithGoogle,
    signOutFirebase,
    syncPortalAndAnnouncementsToCloud,
  } = useFirebase();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AdminTab>('statistik');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [participants, setParticipants] = useState<AdminParticipantRow[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [stages, setStages] = useState<SelectionStage[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [settingsForm, setSettingsForm] = useState<SiteSettings | null>(null);

  const [searchQ, setSearchQ] = useState('');
  const [filterSchool, setFilterSchool] = useState('SEMUA');
  const [filterStatus, setFilterStatus] = useState('SEMUA');

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Participant Detail / Verification Modal
  const [selectedParticipant, setSelectedParticipant] = useState<AdminParticipantRow | null>(null);
  const [editVerifForm, setEditVerifForm] = useState({
    nama_lengkap: '',
    nama_sekolah: '',
    kelas: '',
    no_whatsapp: '',
    status_pendaftaran: 'TERDAFTAR',
    status_verifikasi_berkas: 'MENUNGGU',
    catatan_verifikasi: '',
    berkas_dikunci: false,
    docUpdates: [] as Array<{ id: number; status: string; catatan: string }>,
  });
  const [recoveryInfo, setRecoveryInfo] = useState<{ code: string; expires: string } | null>(null);

  // Score Editor Modal
  const [scoreParticipant, setScoreParticipant] = useState<AdminParticipantRow | null>(null);
  const [scoreForm, setScoreForm] = useState<Record<string, string | number | null>>({});

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<AdminParticipantRow | null>(null);

  // Announcement Form
  const [annForm, setAnnForm] = useState({
    id: 0,
    judul: '',
    kategori: 'Pengumuman Resmi',
    ringkasan: '',
    isi: '',
    tanggal_publish: new Date().toISOString().slice(0, 10),
    is_published: true,
  });

  // Gallery Form
  const [galForm, setGalForm] = useState({
    judul: '',
    deskripsi: '',
    tahun: String(new Date().getFullYear()),
  });
  const [galFile, setGalFile] = useState<File | null>(null);

  // Admin Account Form (Ubah Email & Password Panitia)
  const [adminAccountForm, setAdminAccountForm] = useState({
    nama: '',
    email: '',
    current_password: '',
    new_password: '',
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [statsRes, partRes, annRes] = await Promise.all([
        apiFetch<AdminStats>('/api/admin/stats'),
        apiFetch<{ participants: AdminParticipantRow[] }>(
          `/api/admin/participants?q=${encodeURIComponent(searchQ)}&sekolah=${encodeURIComponent(
            filterSchool,
          )}&status=${encodeURIComponent(filterStatus)}`,
        ),
        apiFetch<{ announcements: Announcement[] }>('/api/admin/announcements'),
      ]);
      setStats(statsRes);
      setParticipants(partRes.participants);
      setAnnouncements(annRes.announcements);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data administrator.');
    } finally {
      setLoading(false);
    }
  }, [searchQ, filterSchool, filterStatus]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (bootstrap) {
      setStages(bootstrap.stages);
      setGallery(bootstrap.gallery);
      setSettingsForm(bootstrap.settings);
    }
  }, [bootstrap]);

  useEffect(() => {
    if (user && user.role === 'admin') {
      setAdminAccountForm((prev) => ({
        ...prev,
        nama: prev.nama || user.nama || 'Panitia Paskibra Gunung Sindur',
        email: prev.email || user.email || '',
      }));
    }
  }, [user]);

  const openDetailModal = (p: AdminParticipantRow) => {
    setSelectedParticipant(p);
    setRecoveryInfo(null);
    setEditVerifForm({
      nama_lengkap: p.nama_lengkap,
      nama_sekolah: p.nama_sekolah,
      kelas: p.kelas,
      no_whatsapp: p.no_whatsapp,
      status_pendaftaran: p.status_pendaftaran,
      status_verifikasi_berkas: p.status_verifikasi_berkas,
      catatan_verifikasi: p.catatan_verifikasi || '',
      berkas_dikunci: p.berkas_dikunci === 1,
      docUpdates: (p.documents || []).map((d) => ({
        id: d.id,
        status: d.status,
        catatan: d.catatan || '',
      })),
    });
  };

  const saveParticipantVerif = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParticipant) return;
    try {
      const res = await apiFetch<{ message: string }>(`/api/admin/participants/${selectedParticipant.id}`, {
        method: 'PUT',
        body: JSON.stringify(editVerifForm),
      });
      showToast(res.message);
      setSelectedParticipant(null);
      await loadAll();
      await refreshBootstrap();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui peserta.');
    }
  };

  const generateRecoveryCode = async (participantId: number) => {
    try {
      const res = await apiFetch<{ recovery_code: string; expires_at: string }>(
        `/api/admin/participants/${participantId}/recovery-code`,
        { method: 'POST' },
      );
      setRecoveryInfo({ code: res.recovery_code, expires: res.expires_at });
      showToast('Kode pemulihan password berhasil dibuat.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat kode pemulihan.');
    }
  };

  const confirmDeleteParticipant = async () => {
    if (!deleteTarget) return;
    try {
      const res = await apiFetch<{ message: string }>(`/api/admin/participants/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      showToast(res.message);
      setDeleteTarget(null);
      await loadAll();
      await refreshBootstrap();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus peserta.');
    }
  };

  const openScoreModal = (p: AdminParticipantRow) => {
    setScoreParticipant(p);
    setScoreForm({
      twk_nilai: p.twk_nilai ?? '',
      twk_status: p.twk_status || 'BELUM',
      twk_catatan: p.twk_catatan || '',
      kepribadian_nilai: p.kepribadian_nilai ?? '',
      kepribadian_status: p.kepribadian_status || 'BELUM',
      kepribadian_catatan: p.kepribadian_catatan || '',
      kesehatan_tinggi: p.kesehatan_tinggi ?? p.tinggi_badan ?? '',
      kesehatan_berat: p.kesehatan_berat ?? p.berat_badan ?? '',
      kesehatan_mata: p.kesehatan_mata || '',
      kesehatan_tulang_belakang: p.kesehatan_tulang_belakang || '',
      kesehatan_telapak_kaki: p.kesehatan_telapak_kaki || '',
      kesehatan_mental: p.kesehatan_mental || '',
      kesehatan_status: p.kesehatan_status || 'BELUM',
      kesehatan_catatan_rahasia: p.kesehatan_catatan_rahasia || '',
      parade_nilai: p.parade_nilai ?? '',
      parade_status: p.parade_status || 'BELUM',
      parade_catatan: p.parade_catatan || '',
      pbb_nilai: p.pbb_nilai ?? '',
      pbb_status: p.pbb_status || 'BELUM',
      pbb_catatan: p.pbb_catatan || '',
      jasmani_pushup: p.jasmani_pushup ?? '',
      jasmani_situp: p.jasmani_situp ?? '',
      jasmani_lari: p.jasmani_lari || '',
      jasmani_nilai: p.jasmani_nilai ?? '',
      jasmani_status: p.jasmani_status || 'BELUM',
      jasmani_catatan: p.jasmani_catatan || '',
      wawancara_nilai: p.wawancara_nilai ?? '',
      wawancara_status: p.wawancara_status || 'BELUM',
      wawancara_catatan: p.wawancara_catatan || '',
      status_akhir: p.status_akhir || 'MENUNGGU_HASIL',
      pesan_panitia: p.pesan_panitia || '',
      lokasi_ujian: p.lokasi_ujian || 'Aula Kecamatan Gunung Sindur',
      ruang_ujian: p.ruang_ujian || 'Ditentukan Panitia',
    });
  };

  const saveParticipantScores = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scoreParticipant) return;
    try {
      const res = await apiFetch<{ message: string }>(`/api/admin/participants/${scoreParticipant.id}/scores`, {
        method: 'PUT',
        body: JSON.stringify(scoreForm),
      });
      showToast(res.message);
      setScoreParticipant(null);
      await loadAll();
      await refreshBootstrap();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan nilai seleksi.');
    }
  };

  const saveStage = async (stage: SelectionStage) => {
    try {
      const res = await apiFetch<{ message: string }>(`/api/admin/stages/${stage.id}`, {
        method: 'PUT',
        body: JSON.stringify(stage),
      });
      showToast(res.message);
      await refreshBootstrap();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan jadwal tahap.');
    }
  };

  const saveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (annForm.id > 0) {
        await apiFetch(`/api/admin/announcements/${annForm.id}`, {
          method: 'PUT',
          body: JSON.stringify(annForm),
        });
        showToast('Pengumuman berhasil diperbarui.');
      } else {
        await apiFetch('/api/admin/announcements', {
          method: 'POST',
          body: JSON.stringify(annForm),
        });
        showToast('Pengumuman baru berhasil diterbitkan.');
      }
      setAnnForm({
        id: 0,
        judul: '',
        kategori: 'Pengumuman Resmi',
        ringkasan: '',
        isi: '',
        tanggal_publish: new Date().toISOString().slice(0, 10),
        is_published: true,
      });
      await loadAll();
      await refreshBootstrap();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan pengumuman.');
    }
  };

  const deleteAnnouncement = async (id: number) => {
    try {
      await apiFetch(`/api/admin/announcements/${id}`, { method: 'DELETE' });
      showToast('Pengumuman dihapus.');
      await loadAll();
      await refreshBootstrap();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus pengumuman.');
    }
  };

  const saveSettings = async (overrideSettings?: SiteSettings) => {
    const payload = overrideSettings || settingsForm;
    if (!payload) return;
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      showToast('Pengaturan website berhasil disimpan.');
      await refreshBootstrap();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    }
  };

  const saveAdminAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const res = await apiFetch<{
        message: string;
        token: string;
        user: { id: number; role: 'admin'; nama: string; email: string };
      }>('/api/admin/account', {
        method: 'PUT',
        body: JSON.stringify(adminAccountForm),
      });
      loginSuccess(res.user, res.token);
      setAdminAccountForm((prev) => ({
        ...prev,
        nama: res.user.nama,
        email: res.user.email,
        current_password: '',
        new_password: '',
      }));
      showToast(res.message);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui akun panitia.');
    }
  };

  const handleSyncCloudPortal = async () => {
    if (!settingsForm) return;
    setErrorMsg('');
    try {
      let currentUser = firebaseUser;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
      }
      const count = await syncPortalAndAnnouncementsToCloud({
        settings: settingsForm,
        stages,
        counts: {
          totalPendaftar: stats?.summary.totalPendaftar ?? 0,
          terverifikasi: stats?.summary.terverifikasi ?? 0,
        },
        announcements,
      });
      showToast(`Portal & ${count} pengumuman berhasil disinkronkan ke Cloud Firestore.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyinkronkan portal ke Cloud Firestore.');
    }
  };

  const handleUploadGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galFile) {
      setErrorMsg('Pilih file foto kegiatan terlebih dahulu.');
      return;
    }
    try {
      const fd = new FormData();
      fd.append('judul', galForm.judul);
      fd.append('deskripsi', galForm.deskripsi);
      fd.append('tahun', galForm.tahun);
      fd.append('image', galFile);
      await apiFetch('/api/admin/gallery', { method: 'POST', body: fd });
      showToast('Foto dokumentasi berhasil ditambahkan.');
      setGalForm({ judul: '', deskripsi: '', tahun: String(new Date().getFullYear()) });
      setGalFile(null);
      await refreshBootstrap();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah foto galeri.');
    }
  };

  const deleteGalleryItem = async (id: number) => {
    try {
      await apiFetch(`/api/admin/gallery/${id}`, { method: 'DELETE' });
      showToast('Foto dokumentasi dihapus.');
      await refreshBootstrap();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghapus foto galeri.');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const schools = bootstrap?.schools || [
    'SMKN 1 GUNUNG SINDUR',
    'SMAN 1 GUNUNG SINDUR',
    'SMK BISTEK',
    'SMA NURUL FALAH',
    'PONDOK MODEREN ALGOJALI',
  ];

  const menuItems: Array<{ key: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'statistik', label: 'Statistik Pendaftar', icon: BarChart3 },
    { key: 'peserta', label: 'Manajemen Peserta', icon: Users },
    { key: 'seleksi', label: 'Tahapan & Penilaian', icon: ClipboardCheck },
    { key: 'pengumuman', label: 'Pengumuman & Hasil', icon: Bell },
    { key: 'pengaturan', label: 'Pengaturan Website', icon: Settings },
  ];

  const maxSchoolCount = Math.max(1, ...(stats?.bySchool.map((s) => s.jumlah) || [1]));

  return (
    <div className="min-h-screen bg-[#FFF5F5]/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Mobile Trigger */}
          <div className="w-full lg:hidden flex items-center justify-between bg-white border border-red-100 rounded-xl px-4 py-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-12-06_at_20.53.03_b4f40c26.jpeg"
                alt="Logo Purna Paskibra Kecamatan Gunung Sindur"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0 shadow-xs"
              />
              <div>
                <p className="text-xs font-bold text-[#D71920]">Dashboard Panitia / Admin</p>
                <p className="text-[11px] text-neutral-500">{user?.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen((p) => !p)}
              className="p-2 rounded-lg text-[#D71920] hover:bg-red-50"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* SIDEBAR ADMIN MERAH PUTIH */}
          <aside
            className={`${
              sidebarOpen ? 'block' : 'hidden'
            } lg:block w-full lg:w-72 shrink-0 bg-white border border-red-100 rounded-2xl shadow-sm overflow-hidden`}
          >
            <div className="bg-gradient-to-br from-[#D71920] to-[#A81117] text-white p-5">
              <div className="flex items-center gap-3">
                <div className="bg-white rounded-full p-1 shrink-0 overflow-hidden flex items-center justify-center">
                  <img
                    src="/assets/aistudio/WhatsApp_Image_2026-12-06_at_20.53.03_b4f40c26.jpeg"
                    alt="Logo Purna Paskibra Kecamatan Gunung Sindur"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 object-cover rounded-full"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wider text-red-100 font-semibold">
                    Panel Administrator
                  </p>
                  <p className="text-sm font-bold text-white truncate">{user?.nama || 'Panitia Paskibra'}</p>
                  <p className="text-[11px] text-red-100 truncate">{user?.email}</p>
                </div>
              </div>
            </div>

            <nav className="p-3 space-y-1">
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
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#D71920] hover:bg-[#FFF5F5] cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Logout Admin</span>
                </button>
              </div>
            </nav>
          </aside>

          {/* MAIN CONTENT */}
          <main className="flex-1 min-w-0 w-full space-y-6">
            {toast && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 flex items-center gap-2 text-sm font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{toast}</span>
              </div>
            )}

            {errorMsg && (
              <div className="bg-[#FFF5F5] border border-[#D71920] text-[#D71920] rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-sm font-medium">
                <span className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </span>
                <button type="button" onClick={() => setErrorMsg('')} className="text-xs underline">
                  Tutup
                </button>
              </div>
            )}

            {/* 1. STATISTIK */}
            {activeTab === 'statistik' && (
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-[#D71920] to-[#B01218] text-white rounded-2xl p-6 shadow-sm">
                  <p className="text-xs uppercase tracking-wider text-red-100 font-semibold">
                    Ringkasan Seleksi Wilayah Gunung Sindur
                  </p>
                  <h1 className="text-2xl font-extrabold mt-1">Dashboard Panitia Seleksi Paskibra</h1>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  <div className="bg-white rounded-xl border border-red-100 border-t-2 border-t-[#D71920] p-4 shadow-xs">
                    <p className="text-xs text-neutral-500 font-semibold">Total Pendaftar</p>
                    <p className="text-2xl font-extrabold text-[#D71920] font-mono tabular-nums mt-1">
                      {stats?.summary.totalPendaftar ?? 0}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-red-100 border-t-2 border-t-[#D71920] p-4 shadow-xs">
                    <p className="text-xs text-neutral-500 font-semibold">Terverifikasi</p>
                    <p className="text-2xl font-extrabold text-neutral-900 font-mono tabular-nums mt-1">
                      {stats?.summary.terverifikasi ?? 0}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-red-100 border-t-2 border-t-[#D71920] p-4 shadow-xs">
                    <p className="text-xs text-neutral-500 font-semibold">Ikut Seleksi</p>
                    <p className="text-2xl font-extrabold text-neutral-900 font-mono tabular-nums mt-1">
                      {stats?.summary.mengikutiSeleksi ?? 0}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-red-100 border-t-2 border-t-[#D71920] p-4 shadow-xs">
                    <p className="text-xs text-neutral-500 font-semibold">Peserta Lolos</p>
                    <p className="text-2xl font-extrabold text-emerald-700 font-mono tabular-nums mt-1">
                      {stats?.summary.lolos ?? 0}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-red-100 border-t-2 border-t-[#D71920] p-4 shadow-xs">
                    <p className="text-xs text-neutral-500 font-semibold">Tidak Lolos</p>
                    <p className="text-2xl font-extrabold text-[#D71920] font-mono tabular-nums mt-1">
                      {stats?.summary.tidakLolos ?? 0}
                    </p>
                  </div>
                </div>

                {/* Grafik Statistik Asal Sekolah & Verifikasi */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 bg-white rounded-2xl border border-red-100 p-6 shadow-xs space-y-4">
                    <h2 className="text-base font-bold text-[#D71920]">Statistik Pendaftar Berdasarkan Asal Sekolah</h2>
                    {!stats || stats.bySchool.length === 0 ? (
                      <p className="text-sm text-neutral-500 py-6 text-center">
                        Belum ada peserta terdaftar dari sekolah wilayah Gunung Sindur.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {stats.bySchool.map((row) => (
                          <div key={row.sekolah} className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-semibold">
                              <span className="text-neutral-800">{row.sekolah}</span>
                              <span className="font-mono tabular-nums text-[#D71920]">{row.jumlah} Peserta</span>
                            </div>
                            <div className="h-3 w-full bg-[#FFF5F5] rounded-full overflow-hidden border border-red-100">
                              <div
                                className="h-full bg-[#D71920] rounded-full transition-all"
                                style={{ width: `${Math.round((row.jumlah / maxSchoolCount) * 100)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-5 bg-white rounded-2xl border border-red-100 p-6 shadow-xs space-y-4">
                    <h2 className="text-base font-bold text-[#D71920]">Status Verifikasi & Hasil Seleksi</h2>
                    <div className="space-y-2.5 text-sm">
                      {(stats?.byVerification || []).map((v) => (
                        <div
                          key={v.status}
                          className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#FFF5F5]/60 border border-red-100"
                        >
                          <span className="font-semibold text-neutral-800">{v.status}</span>
                          <span className="font-mono font-bold text-[#D71920] tabular-nums">{v.jumlah}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. MANAJEMEN PESERTA */}
            {activeTab === 'peserta' && (
              <div className="space-y-5">
                <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] p-5 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-xl font-bold text-[#D71920]">Manajemen Data Peserta</h2>
                    <span className="text-xs font-mono text-neutral-500">
                      Menampilkan {participants.length} peserta
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="relative">
                      <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQ}
                        onChange={(e) => setSearchQ(e.target.value)}
                        placeholder="Cari nama, NISN, NIK, no. reg..."
                        className="w-full pl-9 pr-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      />
                    </div>

                    <select
                      value={filterSchool}
                      onChange={(e) => setFilterSchool(e.target.value)}
                      className="px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#D71920]"
                    >
                      <option value="SEMUA">Semua Sekolah Gunung Sindur</option>
                      {schools.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#D71920]"
                    >
                      <option value="SEMUA">Semua Status</option>
                      <option value="MENUNGGU">Berkas Menunggu</option>
                      <option value="TERVERIFIKASI">Berkas Terverifikasi</option>
                      <option value="DITOLAK">Berkas Ditolak / Perbaikan</option>
                      <option value="LOLOS">Status Akhir: LOLOS</option>
                      <option value="TIDAK_LOLOS">Status Akhir: TIDAK LOLOS</option>
                    </select>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-red-100 shadow-xs overflow-x-auto">
                  {loading ? (
                    <div className="p-10 text-center text-sm text-neutral-500">Memuat data peserta...</div>
                  ) : participants.length === 0 ? (
                    <div className="p-10 text-center text-sm text-neutral-500">
                      Belum ada peserta yang sesuai dengan filter pencarian.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#FFF5F5] border-b border-red-100 text-xs font-bold text-[#D71920] uppercase">
                          <th className="py-3.5 px-4">No. Registrasi</th>
                          <th className="py-3.5 px-4">Nama & NISN</th>
                          <th className="py-3.5 px-4">Asal Sekolah</th>
                          <th className="py-3.5 px-4">Berkas</th>
                          <th className="py-3.5 px-4">Hasil Akhir</th>
                          <th className="py-3.5 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-red-50">
                        {participants.map((p) => (
                          <tr key={p.id} className="hover:bg-[#FFF5F5]/50">
                            <td className="py-3 px-4 font-mono text-xs font-bold text-[#D71920] whitespace-nowrap">
                              {p.nomor_registrasi}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-bold text-neutral-900">{p.nama_lengkap}</p>
                              <p className="text-xs font-mono text-neutral-500">NISN: {p.nisn}</p>
                            </td>
                            <td className="py-3 px-4 text-xs font-semibold text-neutral-700">{p.nama_sekolah}</td>
                            <td className="py-3 px-4 text-xs font-mono font-bold">
                              <span
                                className={
                                  p.status_verifikasi_berkas === 'TERVERIFIKASI'
                                    ? 'text-emerald-700'
                                    : p.status_verifikasi_berkas === 'DITOLAK'
                                      ? 'text-[#D71920]'
                                      : 'text-amber-700'
                                }
                              >
                                {p.status_verifikasi_berkas}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-xs font-mono font-bold text-neutral-800">
                              {(p.status_akhir || 'MENUNGGU_HASIL').replaceAll('_', ' ')}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                              <button
                                type="button"
                                onClick={() => openDetailModal(p)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#D71920] text-white text-xs font-semibold rounded-lg hover:bg-[#A81117] cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Detail / Verif</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openScoreModal(p)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-red-200 text-[#D71920] text-xs font-semibold rounded-lg hover:bg-red-50 cursor-pointer"
                              >
                                <ClipboardCheck className="w-3.5 h-3.5" />
                                <span>Nilai</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(p)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-red-200 text-[#D71920] text-xs font-semibold rounded-lg hover:bg-red-50 cursor-pointer"
                                title="Hapus peserta"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {/* 3. MANAJEMEN TAHAPAN & PENILAIAN */}
            {activeTab === 'seleksi' && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] p-6 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-bold text-[#D71920]">Jadwal & Ketentuan 6 Tahapan Seleksi</h2>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Perubahan di sini langsung tampil di halaman publik Tahapan Seleksi dan Dashboard Peserta.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {stages.map((st, idx) => (
                      <div key={st.id} className="border border-red-100 rounded-xl p-4 bg-[#FFF5F5]/40 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold font-mono text-[#D71920]">{st.subjudul}</span>
                          <button
                            type="button"
                            onClick={() => saveStage(st)}
                            className="px-3.5 py-1.5 bg-[#D71920] text-white text-xs font-bold rounded-lg hover:bg-[#A81117] cursor-pointer"
                          >
                            Simpan Tahap {st.tahap_ke}
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <input
                            type="text"
                            value={st.judul}
                            onChange={(e) => {
                              const next = [...stages];
                              next[idx] = { ...st, judul: e.target.value };
                              setStages(next);
                            }}
                            className="px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
                            placeholder="Judul tahap"
                          />
                          <input
                            type="text"
                            value={st.jadwal_tanggal}
                            onChange={(e) => {
                              const next = [...stages];
                              next[idx] = { ...st, jadwal_tanggal: e.target.value };
                              setStages(next);
                            }}
                            className="px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
                            placeholder="Tanggal / Waktu"
                          />
                          <input
                            type="text"
                            value={st.lokasi}
                            onChange={(e) => {
                              const next = [...stages];
                              next[idx] = { ...st, lokasi: e.target.value };
                              setStages(next);
                            }}
                            className="px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
                            placeholder="Lokasi pelaksanaan"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={st.ketentuan}
                          onChange={(e) => {
                            const next = [...stages];
                            next[idx] = { ...st, ketentuan: e.target.value };
                            setStages(next);
                          }}
                          className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-white"
                          placeholder="Ketentuan pelaksanaan"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Daftar Peserta untuk Input Nilai Cepat */}
                <div className="bg-white rounded-2xl border border-red-100 p-6 shadow-xs space-y-4">
                  <h3 className="text-lg font-bold text-[#D71920]">Input Hasil Seleksi Per Peserta</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-[#FFF5F5] border-b border-red-100 text-xs font-bold text-[#D71920] uppercase">
                          <th className="py-3 px-3">Peserta</th>
                          <th className="py-3 px-3">1. Admin</th>
                          <th className="py-3 px-3">2. Tes Tulis</th>
                          <th className="py-3 px-3">3. Parade</th>
                          <th className="py-3 px-3">4. PBB</th>
                          <th className="py-3 px-3">5. Samapta</th>
                          <th className="py-3 px-3">6. Wawancara</th>
                          <th className="py-3 px-3">Status Akhir</th>
                          <th className="py-3 px-3 text-right">Input</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-red-50">
                        {participants.map((p) => (
                          <tr key={p.id}>
                            <td className="py-2.5 px-3">
                              <p className="font-bold text-neutral-900">{p.nama_lengkap}</p>
                              <p className="text-xs font-mono text-neutral-500">{p.nomor_registrasi}</p>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-xs">{p.status_verifikasi_berkas}</td>
                            <td className="py-2.5 px-3 font-mono text-xs">{p.twk_status}</td>
                            <td className="py-2.5 px-3 font-mono text-xs">{p.parade_status || 'BELUM'}</td>
                            <td className="py-2.5 px-3 font-mono text-xs">{p.pbb_status || 'BELUM'}</td>
                            <td className="py-2.5 px-3 font-mono text-xs">{p.jasmani_status}</td>
                            <td className="py-2.5 px-3 font-mono text-xs">{p.wawancara_status}</td>
                            <td className="py-2.5 px-3 font-mono font-bold text-[#D71920]">
                              {(p.status_akhir || 'MENUNGGU_HASIL').replaceAll('_', ' ')}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => openScoreModal(p)}
                                className="px-3 py-1.5 bg-[#D71920] text-white text-xs font-semibold rounded-lg hover:bg-[#A81117] cursor-pointer"
                              >
                                Kelola Nilai
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 4. MANAJEMEN PENGUMUMAN */}
            {activeTab === 'pengumuman' && (
              <div className="space-y-6">
                {settingsForm && (
                  <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-bold text-[#D71920]">Publikasi Hasil Akhir Seleksi</h2>
                      <p className="text-xs text-neutral-600 mt-1">
                        Jika diaktifkan, daftar kelulusan publik akan tampil di halaman Pengumuman (tanpa data medis).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = {
                          ...settingsForm,
                          hasil_diumumkan: settingsForm.hasil_diumumkan === 'true' ? 'false' : 'true',
                        };
                        setSettingsForm(updated);
                        saveSettings(updated);
                      }}
                      className={`px-5 py-2.5 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        settingsForm.hasil_diumumkan === 'true'
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-[#D71920] text-white hover:bg-[#A81117]'
                      }`}
                    >
                      {settingsForm.hasil_diumumkan === 'true'
                        ? 'Hasil Akhir: SUDAH DIUMUMKAN (Klik untuk Tutup)'
                        : 'Umumkan Hasil Akhir Sekarang'}
                    </button>
                  </div>
                )}

                <form
                  onSubmit={saveAnnouncement}
                  className="bg-white rounded-2xl border border-red-100 p-6 shadow-xs space-y-4"
                >
                  <h3 className="text-lg font-bold text-[#D71920]">
                    {annForm.id > 0 ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Judul Pengumuman</label>
                      <input
                        type="text"
                        required
                        value={annForm.judul}
                        onChange={(e) => setAnnForm({ ...annForm, judul: e.target.value })}
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Tanggal Publish</label>
                      <input
                        type="date"
                        required
                        value={annForm.tanggal_publish}
                        onChange={(e) => setAnnForm({ ...annForm, tanggal_publish: e.target.value })}
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Kategori</label>
                      <input
                        type="text"
                        value={annForm.kategori}
                        onChange={(e) => setAnnForm({ ...annForm, kategori: e.target.value })}
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Ringkasan Singkat</label>
                      <input
                        type="text"
                        required
                        value={annForm.ringkasan}
                        onChange={(e) => setAnnForm({ ...annForm, ringkasan: e.target.value })}
                        className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">Isi Lengkap Pengumuman</label>
                    <textarea
                      rows={4}
                      required
                      value={annForm.isi}
                      onChange={(e) => setAnnForm({ ...annForm, isi: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#D71920] text-white text-sm font-bold rounded-lg hover:bg-[#A81117] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{annForm.id > 0 ? 'Simpan Perubahan' : 'Terbitkan Pengumuman'}</span>
                    </button>
                    {annForm.id > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAnnForm({
                            id: 0,
                            judul: '',
                            kategori: 'Pengumuman Resmi',
                            ringkasan: '',
                            isi: '',
                            tanggal_publish: new Date().toISOString().slice(0, 10),
                            is_published: true,
                          })
                        }
                        className="px-4 py-2 text-xs font-semibold text-neutral-600 border rounded-lg"
                      >
                        Batal Edit
                      </button>
                    )}
                  </div>
                </form>

                <div className="space-y-3">
                  {announcements.map((a) => (
                    <div
                      key={a.id}
                      className="bg-white rounded-xl border border-red-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                    >
                      <div>
                        <p className="text-xs font-mono text-[#D71920]">
                          {a.kategori} · {a.tanggal_publish}
                        </p>
                        <p className="text-sm font-bold text-neutral-900">{a.judul}</p>
                        <p className="text-xs text-neutral-600 mt-0.5">{a.ringkasan}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setAnnForm({
                              id: a.id,
                              judul: a.judul,
                              kategori: a.kategori,
                              ringkasan: a.ringkasan,
                              isi: a.isi,
                              tanggal_publish: a.tanggal_publish,
                              is_published: a.is_published === 1,
                            })
                          }
                          className="px-3 py-1.5 text-xs font-semibold text-[#D71920] border border-red-200 rounded-lg hover:bg-red-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAnnouncement(a.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#D71920] border border-red-200 rounded-lg hover:bg-red-50"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. PENGATURAN WEBSITE */}
            {activeTab === 'pengaturan' && settingsForm && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-[#D71920]">Pengaturan Portal, Sejarah & Kontak Panitia</h2>
                    <button
                      type="button"
                      onClick={() => saveSettings()}
                      className="px-5 py-2.5 bg-[#D71920] text-white text-sm font-bold rounded-lg hover:bg-[#A81117] cursor-pointer"
                    >
                      Simpan Semua Pengaturan
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Status Pendaftaran</label>
                      <select
                        value={settingsForm.status_pendaftaran_portal}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            status_pendaftaran_portal: e.target.value as SiteSettings['status_pendaftaran_portal'],
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg bg-white"
                      >
                        <option value="DIBUKA">DIBUKA</option>
                        <option value="BELUM_DIBUKA">BELUM DIBUKA</option>
                        <option value="DITUTUP">DITUTUP</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Periode Pendaftaran</label>
                      <input
                        type="text"
                        value={settingsForm.periode_pendaftaran}
                        onChange={(e) => setSettingsForm({ ...settingsForm, periode_pendaftaran: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Batas Edit Peserta</label>
                      <input
                        type="text"
                        value={settingsForm.batas_edit_peserta}
                        onChange={(e) => setSettingsForm({ ...settingsForm, batas_edit_peserta: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Informasi Persyaratan Peserta (1 poin per baris)
                    </label>
                    <textarea
                      rows={5}
                      value={settingsForm.persyaratan_umum}
                      onChange={(e) => setSettingsForm({ ...settingsForm, persyaratan_umum: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      Sejarah Resmi Paskibra Kecamatan Gunung Sindur (Dapat Diedit)
                    </label>
                    <textarea
                      rows={5}
                      value={settingsForm.sejarah_gunung_sindur}
                      onChange={(e) => setSettingsForm({ ...settingsForm, sejarah_gunung_sindur: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-red-100">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Alamat Sekretariat</label>
                      <input
                        type="text"
                        value={settingsForm.sekretariat_alamat}
                        onChange={(e) => setSettingsForm({ ...settingsForm, sekretariat_alamat: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Jam Pelayanan</label>
                      <input
                        type="text"
                        value={settingsForm.sekretariat_jam}
                        onChange={(e) => setSettingsForm({ ...settingsForm, sekretariat_jam: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">
                        Nomor WhatsApp Panitia
                      </label>
                      <input
                        type="text"
                        value={settingsForm.sekretariat_whatsapp}
                        onChange={(e) => setSettingsForm({ ...settingsForm, sekretariat_whatsapp: e.target.value })}
                        placeholder="08xxxxxxxxxx"
                        className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Email Resmi Panitia</label>
                      <input
                        type="email"
                        value={settingsForm.sekretariat_email}
                        onChange={(e) => setSettingsForm({ ...settingsForm, sekretariat_email: e.target.value })}
                        placeholder="panitia@domain.id"
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">
                        URL Embed Google Maps (https://...)
                      </label>
                      <input
                        type="url"
                        value={settingsForm.sekretariat_maps_url}
                        onChange={(e) => setSettingsForm({ ...settingsForm, sekretariat_maps_url: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">
                        Tautan Google Maps (https://...)
                      </label>
                      <input
                        type="url"
                        value={settingsForm.sekretariat_maps_link}
                        onChange={(e) => setSettingsForm({ ...settingsForm, sekretariat_maps_link: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {/* Galeri Dokumentasi */}
                <div className="bg-white rounded-2xl border border-red-100 p-6 shadow-xs space-y-5">
                  <h3 className="text-lg font-bold text-[#D71920]">Kelola Galeri Dokumentasi</h3>
                  <form onSubmit={handleUploadGallery} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Judul Foto</label>
                      <input
                        type="text"
                        required
                        value={galForm.judul}
                        onChange={(e) => setGalForm({ ...galForm, judul: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Deskripsi</label>
                      <input
                        type="text"
                        required
                        value={galForm.deskripsi}
                        onChange={(e) => setGalForm({ ...galForm, deskripsi: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">File Foto (JPG/PNG)</label>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={(e) => setGalFile(e.target.files?.[0] || null)}
                        className="w-full text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#D71920] text-white text-sm font-bold rounded-lg hover:bg-[#A81117] cursor-pointer"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span>Unggah Galeri</span>
                    </button>
                  </form>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {gallery.map((g) => (
                      <div key={g.id} className="border border-red-100 rounded-xl overflow-hidden bg-white">
                        <img
                          src={g.image_url}
                          alt={g.judul}
                          referrerPolicy="no-referrer"
                          className="w-full h-32 object-cover"
                        />
                        <div className="p-3 space-y-1">
                          <p className="text-xs font-bold text-neutral-900 truncate">{g.judul}</p>
                          <p className="text-[11px] text-neutral-500 line-clamp-2">{g.deskripsi}</p>
                          <button
                            type="button"
                            onClick={() => deleteGalleryItem(g.id)}
                            className="mt-1 text-xs font-semibold text-[#D71920] hover:underline"
                          >
                            Hapus Foto
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Keamanan Akun Administrator */}
                <form
                  onSubmit={saveAdminAccount}
                  className="bg-white rounded-2xl border border-red-100 p-6 shadow-xs space-y-4"
                >
                  <div>
                    <h3 className="text-lg font-bold text-[#D71920]">Akun Login Resmi Panitia (Email & Password)</h3>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Perbarui nama koordinator, email login resmi panitia, atau buat password baru minimal 8 karakter.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Nama Panitia / Koordinator</label>
                      <input
                        type="text"
                        required
                        value={adminAccountForm.nama}
                        onChange={(e) => setAdminAccountForm({ ...adminAccountForm, nama: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Email Resmi Panitia</label>
                      <input
                        type="email"
                        required
                        value={adminAccountForm.email}
                        onChange={(e) => setAdminAccountForm({ ...adminAccountForm, email: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">Password Saat Ini</label>
                      <input
                        type="password"
                        required
                        value={adminAccountForm.current_password}
                        onChange={(e) => setAdminAccountForm({ ...adminAccountForm, current_password: e.target.value })}
                        placeholder="Masukkan password admin saat ini"
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-neutral-700 mb-1">
                        Password Baru (Opsional, min. 8 karakter)
                      </label>
                      <input
                        type="password"
                        minLength={8}
                        value={adminAccountForm.new_password}
                        onChange={(e) => setAdminAccountForm({ ...adminAccountForm, new_password: e.target.value })}
                        placeholder="Kosongkan jika hanya mengganti email"
                        className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#D71920] text-white text-sm font-bold rounded-lg hover:bg-[#A81117] cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>Simpan Email & Password Panitia</span>
                  </button>
                </form>

                {/* Sinkronisasi Cloud Firestore (Firebase) */}
                <div className="bg-white rounded-2xl border border-red-100 p-6 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-[#D71920] flex items-center gap-2">
                        <Cloud className="w-5 h-5" />
                        <span>Sinkronisasi Cloud Firestore (Firebase)</span>
                      </h3>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Cadangkan konfigurasi portal publik, ringkasan 6 tahapan seleksi, dan pengumuman resmi ke Cloud
                        Firestore menggunakan akun Google administrator ({BOOTSTRAP_ADMIN_EMAIL}).
                      </p>
                    </div>
                    {firebaseUser && (
                      <button
                        type="button"
                        onClick={() => signOutFirebase()}
                        disabled={firebaseLoading}
                        className="px-3 py-1.5 text-xs font-semibold text-[#D71920] border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                      >
                        Putus Akun Google
                      </button>
                    )}
                  </div>

                  {firebaseUser ? (
                    <div className="flex flex-wrap items-center justify-between gap-4 bg-[#FFF5F5] border border-red-100 rounded-xl p-4">
                      <div className="text-xs space-y-0.5">
                        <p className="font-bold text-neutral-900">
                          Google Terhubung: {firebaseUser.email}
                        </p>
                        <p className={isFirebaseAdmin ? 'text-emerald-700 font-semibold' : 'text-[#D71920] font-semibold'}>
                          {isFirebaseAdmin
                            ? 'Hak akses administrator Cloud Firestore aktif.'
                            : `Akun ini bukan administrator terdaftar (${BOOTSTRAP_ADMIN_EMAIL}).`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleSyncCloudPortal}
                        disabled={firebaseLoading || !isFirebaseAdmin}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#D71920] text-white text-xs font-bold rounded-lg hover:bg-[#A81117] disabled:opacity-50 cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                        <span>{firebaseLoading ? 'Menyinkronkan...' : 'Sinkronkan Portal & Pengumuman'}</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => signInWithGoogle()}
                      disabled={firebaseLoading}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-red-200 text-[#D71920] text-sm font-bold rounded-lg hover:bg-[#FFF5F5] disabled:opacity-60 cursor-pointer"
                    >
                      <Cloud className="w-4 h-4" />
                      <span>{firebaseLoading ? 'Menghubungkan...' : 'Hubungkan Akun Google Panitia'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* MODAL DETAIL & VERIFIKASI DOKUMEN PESERTA */}
      {selectedParticipant && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setSelectedParticipant(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-red-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-[#D71920] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-red-100 font-mono">{selectedParticipant.nomor_registrasi}</p>
                <h3 className="text-lg font-bold">{selectedParticipant.nama_lengkap}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="px-3 py-1 bg-white text-[#D71920] text-xs font-bold rounded-lg"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={saveParticipantVerif} className="p-6 space-y-6">
              {/* Biodata & Kesehatan Ringkas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm bg-[#FFF5F5] border border-red-100 rounded-xl p-4">
                <div className="space-y-1">
                  <p>
                    <strong>NISN / NIK:</strong>{' '}
                    <span className="font-mono">
                      {selectedParticipant.nisn} / {selectedParticipant.nik}
                    </span>
                  </p>
                  <p>
                    <strong>TTL:</strong> {selectedParticipant.tempat_lahir}, {selectedParticipant.tanggal_lahir}
                  </p>
                  <p>
                    <strong>Alamat:</strong> {selectedParticipant.alamat_lengkap}, Desa{' '}
                    {selectedParticipant.desa_kelurahan}
                  </p>
                  <p>
                    <strong>Ortu:</strong> {selectedParticipant.nama_ayah} & {selectedParticipant.nama_ibu} (
                    {selectedParticipant.no_whatsapp_ortu})
                  </p>
                </div>
                <div className="space-y-1">
                  <p>
                    <strong>TB / BB:</strong> {selectedParticipant.tinggi_badan} cm / {selectedParticipant.berat_badan}{' '}
                    kg
                  </p>
                  <p>
                    <strong>Penglihatan / Kacamata:</strong> {selectedParticipant.gangguan_penglihatan} /{' '}
                    {selectedParticipant.menggunakan_kacamata}
                  </p>
                  <p>
                    <strong>Riwayat Kesehatan:</strong> {selectedParticipant.riwayat_kesehatan || 'Tidak ada'}
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => generateRecoveryCode(selectedParticipant.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-red-200 text-[#D71920] text-xs font-bold rounded-lg hover:bg-red-50"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Buat Kode Reset Password Peserta</span>
                    </button>
                    {recoveryInfo && (
                      <p className="mt-1.5 text-xs font-mono bg-white border border-red-200 rounded px-2.5 py-1.5 text-[#D71920]">
                        Kode Reset (berlaku 15 menit): <strong>{recoveryInfo.code}</strong>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Edit Data Dasar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    value={editVerifForm.nama_lengkap}
                    onChange={(e) => setEditVerifForm({ ...editVerifForm, nama_lengkap: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Asal Sekolah</label>
                  <input
                    type="text"
                    value={editVerifForm.nama_sekolah}
                    onChange={(e) => setEditVerifForm({ ...editVerifForm, nama_sekolah: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">No. WhatsApp</label>
                  <input
                    type="text"
                    value={editVerifForm.no_whatsapp}
                    onChange={(e) => setEditVerifForm({ ...editVerifForm, no_whatsapp: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border rounded-lg"
                  />
                </div>
              </div>

              {/* Verifikasi Dokumen */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-[#D71920]">Verifikasi 5 Dokumen Wajib</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(selectedParticipant.documents || []).map((doc) => {
                    const upd = editVerifForm.docUpdates.find((d) => d.id === doc.id);
                    return (
                      <div key={doc.id} className="border border-red-100 rounded-xl p-3 space-y-2.5">
                        <p className="text-xs font-bold text-neutral-900">{DOC_LABELS[doc.doc_type]}</p>
                        <div className="h-40 rounded-lg overflow-hidden border border-red-50 bg-neutral-50">
                          <ProtectedMedia
                            docId={doc.id}
                            mimeType={doc.mime_type}
                            alt={DOC_LABELS[doc.doc_type]}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <select
                          value={upd?.status || doc.status}
                          onChange={(e) => {
                            const next = editVerifForm.docUpdates.map((item) =>
                              item.id === doc.id ? { ...item, status: e.target.value } : item,
                            );
                            setEditVerifForm({ ...editVerifForm, docUpdates: next });
                          }}
                          className="w-full px-2.5 py-1.5 text-xs border rounded-lg bg-white"
                        >
                          <option value="MENUNGGU">MENUNGGU</option>
                          <option value="TERVERIFIKASI">TERVERIFIKASI</option>
                          <option value="PERLU_PERBAIKAN">PERLU PERBAIKAN</option>
                        </select>
                        <input
                          type="text"
                          value={upd?.catatan || ''}
                          onChange={(e) => {
                            const next = editVerifForm.docUpdates.map((item) =>
                              item.id === doc.id ? { ...item, catatan: e.target.value } : item,
                            );
                            setEditVerifForm({ ...editVerifForm, docUpdates: next });
                          }}
                          placeholder="Catatan dokumen (opsional)"
                          className="w-full px-2.5 py-1.5 text-xs border rounded-lg"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Status Verifikasi Keseluruhan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-red-100">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Status Verifikasi Keseluruhan
                  </label>
                  <select
                    value={editVerifForm.status_verifikasi_berkas}
                    onChange={(e) => setEditVerifForm({ ...editVerifForm, status_verifikasi_berkas: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg bg-white font-semibold"
                  >
                    <option value="MENUNGGU">MENUNGGU</option>
                    <option value="TERVERIFIKASI">TERVERIFIKASI</option>
                    <option value="DITOLAK">DITOLAK / PERLU PERBAIKAN</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Catatan Verifikasi Panitia</label>
                  <input
                    type="text"
                    value={editVerifForm.catatan_verifikasi}
                    onChange={(e) => setEditVerifForm({ ...editVerifForm, catatan_verifikasi: e.target.value })}
                    className="w-full px-3 py-2 text-sm border rounded-lg"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editVerifForm.berkas_dikunci}
                  onChange={(e) => setEditVerifForm({ ...editVerifForm, berkas_dikunci: e.target.checked })}
                  className="w-4 h-4 accent-[#D71920]"
                />
                <span>Kunci data peserta agar tidak dapat diubah lagi oleh peserta</span>
              </label>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedParticipant(null)}
                  className="px-4 py-2 text-sm font-semibold text-neutral-600 border rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#D71920] text-white text-sm font-bold rounded-lg hover:bg-[#A81117]"
                >
                  Simpan Verifikasi & Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL INPUT NILAI 5 TAHAPAN SELEKSI */}
      {scoreParticipant && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setScoreParticipant(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-red-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-[#D71920] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-red-100 font-mono">{scoreParticipant.nomor_registrasi}</p>
                <h3 className="text-lg font-bold">Input Nilai Seleksi · {scoreParticipant.nama_lengkap}</h3>
              </div>
              <button
                type="button"
                onClick={() => setScoreParticipant(null)}
                className="px-3 py-1 bg-white text-[#D71920] text-xs font-bold rounded-lg"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={saveParticipantScores} className="p-6 space-y-5 text-sm">
              {/* Info Tahap 1 */}
              <div className="bg-[#FFF5F5] border border-red-100 rounded-xl px-4 py-3 text-xs text-neutral-700">
                <strong className="text-[#D71920]">Tahap 1 (Administrasi):</strong> Status verifikasi berkas & data saat ini:{' '}
                <span className="font-mono font-bold text-[#D71920]">{scoreParticipant.status_verifikasi_berkas}</span>{' '}
                (diubah melalui menu Data Peserta).
              </div>

              {/* Tahap 2 Tes Tulis */}
              <div className="border border-red-100 rounded-xl p-4 space-y-3">
                <h4 className="font-bold text-[#D71920]">Tahap 2 — Tes Tulis (Wawasan Kebangsaan & Kepribadian)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="number"
                    placeholder="Nilai Tes Tulis"
                    value={scoreForm.twk_nilai ?? ''}
                    onChange={(e) => setScoreForm({ ...scoreForm, twk_nilai: e.target.value })}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <select
                    value={String(scoreForm.twk_status)}
                    onChange={(e) => setScoreForm({ ...scoreForm, twk_status: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  >
                    <option value="BELUM">Tes Tulis: BELUM</option>
                    <option value="LOLOS">Tes Tulis: LOLOS</option>
                    <option value="TIDAK_LOLOS">Tes Tulis: TIDAK LOLOS</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Nilai Kepribadian"
                    value={scoreForm.kepribadian_nilai ?? ''}
                    onChange={(e) => setScoreForm({ ...scoreForm, kepribadian_nilai: e.target.value })}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <select
                    value={String(scoreForm.kepribadian_status)}
                    onChange={(e) => setScoreForm({ ...scoreForm, kepribadian_status: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  >
                    <option value="BELUM">Kepribadian: BELUM</option>
                    <option value="LOLOS">Kepribadian: LOLOS</option>
                    <option value="TIDAK_LOLOS">Kepribadian: TIDAK LOLOS</option>
                  </select>
                </div>
              </div>

              {/* Tahap 3 Parade & Pemeriksaan Kesehatan Awal */}
              <div className="border border-red-100 rounded-xl p-4 bg-[#FFF5F5]/40 space-y-3">
                <h4 className="font-bold text-[#D71920]">Tahap 3 — Seleksi Parade & Pemeriksaan Fisik</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="number"
                    placeholder="Nilai Parade"
                    value={scoreForm.parade_nilai ?? ''}
                    onChange={(e) => setScoreForm({ ...scoreForm, parade_nilai: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  />
                  <select
                    value={String(scoreForm.parade_status || 'BELUM')}
                    onChange={(e) => setScoreForm({ ...scoreForm, parade_status: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  >
                    <option value="BELUM">Parade: BELUM</option>
                    <option value="LOLOS">Parade: LOLOS</option>
                    <option value="TIDAK_LOLOS">Parade: TIDAK LOLOS</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Catatan Parade"
                    value={String(scoreForm.parade_catatan || '')}
                    onChange={(e) => setScoreForm({ ...scoreForm, parade_catatan: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  />
                  <input
                    type="number"
                    placeholder="Tinggi (cm)"
                    value={scoreForm.kesehatan_tinggi ?? ''}
                    onChange={(e) => setScoreForm({ ...scoreForm, kesehatan_tinggi: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  />
                  <input
                    type="number"
                    placeholder="Berat (kg)"
                    value={scoreForm.kesehatan_berat ?? ''}
                    onChange={(e) => setScoreForm({ ...scoreForm, kesehatan_berat: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  />
                  <select
                    value={String(scoreForm.kesehatan_status)}
                    onChange={(e) => setScoreForm({ ...scoreForm, kesehatan_status: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  >
                    <option value="BELUM">Kesehatan: BELUM</option>
                    <option value="LOLOS">Kesehatan: LOLOS</option>
                    <option value="TIDAK_LOLOS">Kesehatan: TIDAK LOLOS</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Kesehatan Mata"
                    value={String(scoreForm.kesehatan_mata || '')}
                    onChange={(e) => setScoreForm({ ...scoreForm, kesehatan_mata: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Tulang Belakang (Skoliosis)"
                    value={String(scoreForm.kesehatan_tulang_belakang || '')}
                    onChange={(e) => setScoreForm({ ...scoreForm, kesehatan_tulang_belakang: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Telapak Kaki (Flat Feet)"
                    value={String(scoreForm.kesehatan_telapak_kaki || '')}
                    onChange={(e) => setScoreForm({ ...scoreForm, kesehatan_telapak_kaki: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Kesehatan Mental & Psikologis"
                    value={String(scoreForm.kesehatan_mental || '')}
                    onChange={(e) => setScoreForm({ ...scoreForm, kesehatan_mental: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Catatan Rahasia Petugas Kesehatan"
                    value={String(scoreForm.kesehatan_catatan_rahasia || '')}
                    onChange={(e) => setScoreForm({ ...scoreForm, kesehatan_catatan_rahasia: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  />
                </div>
              </div>

              {/* Tahap 4 PBB */}
              <div className="border border-red-100 rounded-xl p-4 space-y-3">
                <h4 className="font-bold text-[#D71920]">Tahap 4 — Seleksi PBB (Peraturan Baris-Berbaris)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="number"
                    placeholder="Nilai PBB"
                    value={scoreForm.pbb_nilai ?? ''}
                    onChange={(e) => setScoreForm({ ...scoreForm, pbb_nilai: e.target.value })}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <select
                    value={String(scoreForm.pbb_status || 'BELUM')}
                    onChange={(e) => setScoreForm({ ...scoreForm, pbb_status: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  >
                    <option value="BELUM">PBB: BELUM</option>
                    <option value="LOLOS">PBB: LOLOS</option>
                    <option value="TIDAK_LOLOS">PBB: TIDAK LOLOS</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Catatan Penilaian PBB"
                    value={String(scoreForm.pbb_catatan || '')}
                    onChange={(e) => setScoreForm({ ...scoreForm, pbb_catatan: e.target.value })}
                    className="px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>

              {/* Tahap 5 Samapta */}
              <div className="border border-red-100 rounded-xl p-4 space-y-3">
                <h4 className="font-bold text-[#D71920]">Tahap 5 — Seleksi Samapta (Kesemaptaan Jasmani)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                  <input
                    type="number"
                    placeholder="Push Up"
                    value={scoreForm.jasmani_pushup ?? ''}
                    onChange={(e) => setScoreForm({ ...scoreForm, jasmani_pushup: e.target.value })}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <input
                    type="number"
                    placeholder="Sit Up"
                    value={scoreForm.jasmani_situp ?? ''}
                    onChange={(e) => setScoreForm({ ...scoreForm, jasmani_situp: e.target.value })}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="Lari (Putaran/Waktu)"
                    value={String(scoreForm.jasmani_lari || '')}
                    onChange={(e) => setScoreForm({ ...scoreForm, jasmani_lari: e.target.value })}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <input
                    type="number"
                    placeholder="Nilai Samapta"
                    value={scoreForm.jasmani_nilai ?? ''}
                    onChange={(e) => setScoreForm({ ...scoreForm, jasmani_nilai: e.target.value })}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <select
                    value={String(scoreForm.jasmani_status)}
                    onChange={(e) => setScoreForm({ ...scoreForm, jasmani_status: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  >
                    <option value="BELUM">Samapta: BELUM</option>
                    <option value="LOLOS">Samapta: LOLOS</option>
                    <option value="TIDAK_LOLOS">Samapta: TIDAK LOLOS</option>
                  </select>
                </div>
              </div>

              {/* Tahap 6 Wawancara & Keputusan Akhir */}
              <div className="border border-red-100 rounded-xl p-4 space-y-3">
                <h4 className="font-bold text-[#D71920]">Tahap 6 — Wawancara, Ruang Ujian & Keputusan Akhir</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="number"
                    placeholder="Nilai Wawancara"
                    value={scoreForm.wawancara_nilai ?? ''}
                    onChange={(e) => setScoreForm({ ...scoreForm, wawancara_nilai: e.target.value })}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <select
                    value={String(scoreForm.wawancara_status)}
                    onChange={(e) => setScoreForm({ ...scoreForm, wawancara_status: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white"
                  >
                    <option value="BELUM">Wawancara: BELUM</option>
                    <option value="LOLOS">Wawancara: LOLOS</option>
                    <option value="TIDAK_LOLOS">Wawancara: TIDAK LOLOS</option>
                  </select>
                  <select
                    value={String(scoreForm.status_akhir)}
                    onChange={(e) => setScoreForm({ ...scoreForm, status_akhir: e.target.value })}
                    className="px-3 py-2 border rounded-lg bg-white font-bold text-[#D71920]"
                  >
                    <option value="MENUNGGU_HASIL">AKHIR: MENUNGGU HASIL</option>
                    <option value="LOLOS">AKHIR: LOLOS</option>
                    <option value="TIDAK_LOLOS">AKHIR: TIDAK LOLOS</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Lokasi Ujian pada Kartu PPK"
                    value={String(scoreForm.lokasi_ujian || '')}
                    onChange={(e) => setScoreForm({ ...scoreForm, lokasi_ujian: e.target.value })}
                    className="px-3 py-2 border rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="Ruang / Kelompok Ujian"
                    value={String(scoreForm.ruang_ujian || '')}
                    onChange={(e) => setScoreForm({ ...scoreForm, ruang_ujian: e.target.value })}
                    className="px-3 py-2 border rounded-lg"
                  />
                </div>

                <textarea
                  rows={2}
                  placeholder="Pesan resmi panitia untuk peserta (tampil di pengumuman kelulusan)"
                  value={String(scoreForm.pesan_panitia || '')}
                  onChange={(e) => setScoreForm({ ...scoreForm, pesan_panitia: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setScoreParticipant(null)}
                  className="px-4 py-2 text-sm font-semibold text-neutral-600 border rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#D71920] text-white text-sm font-bold rounded-lg hover:bg-[#A81117]"
                >
                  Simpan Penilaian
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS PESERTA */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 border border-red-200 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[#D71920]">Konfirmasi Hapus Data Peserta</h3>
            <p className="text-sm text-neutral-700">
              Apakah Anda yakin ingin menghapus data peserta{' '}
              <strong>{deleteTarget.nama_lengkap}</strong> ({deleteTarget.nomor_registrasi}) beserta seluruh berkas
              dokumennya? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-semibold text-neutral-600 border rounded-lg"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDeleteParticipant}
                className="px-4 py-2 bg-[#D71920] text-white text-sm font-bold rounded-lg hover:bg-[#A81117]"
              >
                Ya, Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
