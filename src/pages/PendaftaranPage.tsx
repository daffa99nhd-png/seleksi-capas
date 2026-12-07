import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, FileText, Lock, Upload, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { WaveRedToWhite, WaveSoftRedToRed } from '../components/PaskibraVisuals';

interface DocSlot {
  key: 'foto_diri' | 'pas_foto' | 'kartu_pelajar' | 'surat_izin_ortu' | 'surat_keterangan_sehat';
  label: string;
  hint: string;
}

const DOC_SLOTS: DocSlot[] = [
  { key: 'foto_diri', label: 'Foto Diri (Seluruh Badan)', hint: 'Format JPG/PNG/PDF · Maks 5 MB' },
  { key: 'pas_foto', label: 'Pas Foto Resmi (Latar Merah)', hint: 'Format JPG/PNG · Digunakan untuk Kartu Ujian PPK' },
  { key: 'kartu_pelajar', label: 'Kartu Pelajar / Surat Keterangan Siswa', hint: 'Format JPG/PNG/PDF · Maks 5 MB' },
  { key: 'surat_izin_ortu', label: 'Surat Izin Orang Tua / Wali', hint: 'Bertanda tangan orang tua/wali · JPG/PNG/PDF' },
  {
    key: 'surat_keterangan_sehat',
    label: 'Surat Keterangan Sehat (Wajib)',
    hint: 'Dari Puskesmas/Dokter/Klinik · JPG/PNG/PDF',
  },
];

export function PendaftaranPage() {
  const { bootstrap, loginSuccess, refreshBootstrap } = useAuth();
  const settings = bootstrap?.settings;
  const schools = bootstrap?.schools || [
    'SMKN 1 GUNUNG SINDUR',
    'SMAN 1 GUNUNG SINDUR',
    'SMK BISTEK',
    'SMA NURUL FALAH',
    'PONDOK MODEREN ALGOZALI',
  ];
  const villages = bootstrap?.villages || [
    'Cibadung',
    'Cibinong',
    'Cidokom',
    'Curug',
    'Gunung Sindur',
    'Jampang',
    'Pabuaran',
    'Padurenan',
    'Pengasinan',
    'Rawakalong',
  ];

  const [form, setForm] = useState({
    nama_lengkap: '',
    nisn: '',
    nik: '',
    tempat_lahir: '',
    tanggal_lahir: '',
    jenis_kelamin: 'Laki-laki',
    agama: 'Islam',
    alamat_lengkap: '',
    desa_kelurahan: 'Gunung Sindur',
    no_whatsapp: '',
    email: '',
    asal_sekolah_kategori: schools[0] || 'SMKN 1 GUNUNG SINDUR',
    nama_sekolah: schools[0] || 'SMKN 1 GUNUNG SINDUR',
    kelas: 'X',
    alamat_sekolah: '',
    nama_pembimbing: '',
    nama_ayah: '',
    nama_ibu: '',
    no_whatsapp_ortu: '',
    alamat_ortu: '',
    tinggi_badan: '',
    berat_badan: '',
    gangguan_penglihatan: 'Tidak',
    menggunakan_kacamata: 'Tidak',
    riwayat_kesehatan: '',
    password: '',
    konfirmasi_password: '',
    persetujuan_kebenaran: false,
    persetujuan_ortu: false,
  });

  const [files, setFiles] = useState<Record<string, File | null>>({
    foto_diri: null,
    pas_foto: null,
    kartu_pelajar: null,
    surat_izin_ortu: null,
    surat_keterangan_sehat: null,
  });

  const [previewDoc, setPreviewDoc] = useState<{ label: string; url: string; isPdf: boolean } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successData, setSuccessData] = useState<{ nomor_registrasi: string; nama_lengkap: string } | null>(null);

  const filePreviewUrls = useMemo(() => {
    const map: Record<string, string> = {};
    for (const [key, file] of Object.entries(files)) {
      if (file) map[key] = URL.createObjectURL(file);
    }
    return map;
  }, [files]);

  const portalStatus = settings?.status_pendaftaran_portal || 'DIBUKA';

  const handleSchoolCategoryChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      asal_sekolah_kategori: value,
      nama_sekolah: value === 'LAINNYA' ? '' : value,
    }));
  };

  const handleFileChange = (key: DocSlot['key'], file: File | null) => {
    if (file && file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran berkas tidak boleh melebihi 5 MB.');
      return;
    }
    setErrorMsg('');
    setFiles((prev) => ({ ...prev, [key]: file }));
  };

  const validateClient = (): string | null => {
    if (form.nama_lengkap.trim().length < 3) return 'Nama lengkap wajib diisi minimal 3 karakter.';
    if (!/^\d{10}$/.test(form.nisn.trim())) return 'NISN wajib diisi tepat 10 digit angka.';
    if (!/^\d{16}$/.test(form.nik.trim())) return 'NIK wajib diisi dan harus tepat 16 digit angka.';
    if (!form.tempat_lahir.trim() || !form.tanggal_lahir) return 'Tempat dan tanggal lahir wajib diisi.';
    if (!form.alamat_lengkap.trim()) return 'Alamat lengkap wajib diisi.';
    if (!/^(\+62|62|0)8[1-9][0-9]{6,11}$/.test(form.no_whatsapp.replace(/[\s\-()]/g, ''))) {
      return 'Nomor WhatsApp peserta harus format Indonesia yang valid (contoh: 0812xxxxxxxx).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      return 'Format alamat email peserta tidak valid.';
    }
    if (!form.nama_sekolah.trim() || !form.alamat_sekolah.trim() || !form.nama_pembimbing.trim()) {
      return 'Seluruh data sekolah dan nama guru pembimbing wajib dilengkapi.';
    }
    if (!form.nama_ayah.trim() || !form.nama_ibu.trim() || !form.alamat_ortu.trim()) {
      return 'Data nama ayah, ibu, dan alamat orang tua wajib diisi.';
    }
    if (!/^(\+62|62|0)8[1-9][0-9]{6,11}$/.test(form.no_whatsapp_ortu.replace(/[\s\-()]/g, ''))) {
      return 'Nomor WhatsApp orang tua harus format Indonesia yang valid.';
    }
    const tb = Number(form.tinggi_badan);
    const bb = Number(form.berat_badan);
    if (!tb || tb < 130 || tb > 220) return 'Tinggi badan wajib diisi antara 130 - 220 cm.';
    if (!bb || bb < 30 || bb > 150) return 'Berat badan wajib diisi antara 30 - 150 kg.';
    if (form.password.length < 6) return 'Password akun peserta minimal 6 karakter.';
    if (form.password !== form.konfirmasi_password) return 'Konfirmasi password tidak sama.';
    for (const slot of DOC_SLOTS) {
      if (!files[slot.key]) return `Dokumen wajib "${slot.label}" belum diunggah.`;
    }
    if (!form.persetujuan_kebenaran || !form.persetujuan_ortu) {
      return 'Harap centang persetujuan kebenaran data dan izin orang tua/wali.';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const validationErr = validateClient();
    if (validationErr) {
      setErrorMsg(validationErr);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k !== 'konfirmasi_password') fd.append(k, String(v));
      });
      for (const slot of DOC_SLOTS) {
        const file = files[slot.key];
        if (file) fd.append(slot.key, file);
      }

      const res = await apiFetch<{
        nomor_registrasi: string;
        token: string;
        user: { id: number; role: 'participant'; nama_lengkap: string; nomor_registrasi: string; email: string };
      }>('/api/participants/register', {
        method: 'POST',
        body: fd,
      });

      loginSuccess(res.user, res.token);
      await refreshBootstrap();
      setSuccessData({
        nomor_registrasi: res.nomor_registrasi,
        nama_lengkap: res.user.nama_lengkap,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim pendaftaran.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      <section className="bg-gradient-to-br from-[#D71920] to-[#A81117] text-white pt-12 pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-red-100">
            Formulir Pendaftaran Resmi · {settings?.periode_pendaftaran || '2026'}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold mt-2">Pendaftaran Calon Anggota Paskibra</h1>
          <p className="mt-2.5 text-sm sm:text-base text-red-50 max-w-2xl">
            Kecamatan Gunung Sindur, Kabupaten Bogor. Isi seluruh data secara jujur dan unggah dokumen persyaratan yang
            sah.
          </p>
        </div>
        <div className="mt-8">
          <WaveRedToWhite />
        </div>
      </section>

      <section className="py-10 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {successData ? (
            <div className="bg-white rounded-2xl border border-red-200 border-t-4 border-t-[#D71920] shadow-md p-8 text-center space-y-6">
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#D71920]">Pendaftaran Berhasil</p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 mt-1">
                  Selamat, {successData.nama_lengkap}
                </h2>
                <p className="text-sm text-neutral-600 mt-2">
                  Data dan dokumen Anda telah tersimpan aman di database panitia. Nomor urut registrasi berikut sekaligus
                  menjadi nomor pada Kartu Ujian PPK dan akun login Anda.
                </p>
              </div>

              <div className="bg-[#FFF5F5] border border-red-200 rounded-xl p-5 max-w-md mx-auto">
                <p className="text-xs font-semibold text-neutral-600 uppercase">
                  Nomor Registrasi &amp; Kartu Ujian PPK
                </p>
                <p className="text-2xl font-extrabold text-[#D71920] font-mono tabular-nums mt-1">
                  {successData.nomor_registrasi}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  to="/dashboard/peserta"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#D71920] text-white font-bold text-sm rounded-lg hover:bg-[#A81117] transition-colors"
                >
                  <span>Buka Dashboard & Cetak Kartu Ujian</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : portalStatus !== 'DIBUKA' ? (
            <div className="bg-[#FFF5F5] border border-red-200 rounded-2xl p-10 text-center space-y-4">
              <Lock className="w-12 h-12 text-[#D71920] mx-auto" />
              <h2 className="text-2xl font-bold text-[#D71920]">
                {portalStatus === 'BELUM_DIBUKA'
                  ? 'Pendaftaran Belum Dibuka'
                  : 'Periode Pendaftaran Telah Ditutup'}
              </h2>
              <p className="text-sm text-neutral-700 max-w-md mx-auto">
                Peserta yang sudah terdaftar tetap dapat masuk melalui halaman Login Peserta untuk memantau jadwal dan
                pengumuman seleksi.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D71920] text-white text-sm font-semibold rounded-lg hover:bg-[#A81117]"
              >
                <span>Login Peserta</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8">
              {errorMsg && (
                <div className="bg-[#FFF5F5] border border-[#D71920] text-[#D71920] rounded-xl p-4 flex items-start gap-3 text-sm font-medium">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* A. DATA DIRI */}
              <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] shadow-sm p-6 sm:p-7 space-y-5">
                <h2 className="text-lg font-bold text-[#D71920]">A. Data Diri Calon Peserta</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Nama Lengkap (Sesuai Ijazah/KK) *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.nama_lengkap}
                      onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="Masukkan nama lengkap"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      NISN (10 Digit) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      value={form.nisn}
                      onChange={(e) => setForm({ ...form, nisn: e.target.value.replace(/\D/g, '') })}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="0012345678"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      NIK (16 Digit — Wajib) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={16}
                      value={form.nik}
                      onChange={(e) => setForm({ ...form, nik: e.target.value.replace(/\D/g, '') })}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="3201xxxxxxxxxxxx"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Tempat Lahir *</label>
                    <input
                      type="text"
                      required
                      value={form.tempat_lahir}
                      onChange={(e) => setForm({ ...form, tempat_lahir: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="Kabupaten Bogor"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Tanggal Lahir *</label>
                    <input
                      type="date"
                      required
                      value={form.tanggal_lahir}
                      onChange={(e) => setForm({ ...form, tanggal_lahir: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Jenis Kelamin *</label>
                    <select
                      value={form.jenis_kelamin}
                      onChange={(e) => setForm({ ...form, jenis_kelamin: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#D71920]"
                    >
                      <option value="Laki-laki">Laki-laki (Putra)</option>
                      <option value="Perempuan">Perempuan (Putri)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Agama *</label>
                    <select
                      value={form.agama}
                      onChange={(e) => setForm({ ...form, agama: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#D71920]"
                    >
                      <option value="Islam">Islam</option>
                      <option value="Kristen Protestan">Kristen Protestan</option>
                      <option value="Katolik">Katolik</option>
                      <option value="Hindu">Hindu</option>
                      <option value="Buddha">Buddha</option>
                      <option value="Konghucu">Konghucu</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Desa / Kelurahan *</label>
                    <select
                      value={form.desa_kelurahan}
                      onChange={(e) => setForm({ ...form, desa_kelurahan: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#D71920]"
                    >
                      {villages.map((v) => (
                        <option key={v} value={v}>
                          Desa {v}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Nomor WhatsApp Aktif *
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.no_whatsapp}
                      onChange={(e) => setForm({ ...form, no_whatsapp: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="0812xxxxxxxx"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Email Aktif *</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="nama@email.com"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Alamat Lengkap *</label>
                    <textarea
                      rows={2}
                      required
                      value={form.alamat_lengkap}
                      onChange={(e) => setForm({ ...form, alamat_lengkap: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="Nama jalan, RT/RW, kampung"
                    />
                  </div>
                </div>
              </div>

              {/* B. DATA SEKOLAH */}
              <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] shadow-sm p-6 sm:p-7 space-y-5">
                <h2 className="text-lg font-bold text-[#D71920]">B. Data Sekolah</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Asal Sekolah Kecamatan Gunung Sindur *
                    </label>
                    <select
                      value={form.asal_sekolah_kategori}
                      onChange={(e) => handleSchoolCategoryChange(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-semibold border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#D71920]"
                    >
                      {schools.map((sch) => (
                        <option key={sch} value={sch}>
                          {sch}
                        </option>
                      ))}
                      <option value="LAINNYA">Sekolah Lainnya di Gunung Sindur</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Nama Sekolah *</label>
                    <input
                      type="text"
                      required
                      readOnly={form.asal_sekolah_kategori !== 'LAINNYA'}
                      value={form.nama_sekolah}
                      onChange={(e) => setForm({ ...form, nama_sekolah: e.target.value })}
                      className={`w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920] ${
                        form.asal_sekolah_kategori !== 'LAINNYA' ? 'bg-red-50/40 font-semibold' : ''
                      }`}
                      placeholder="Tuliskan nama sekolah lengkap"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Kelas *</label>
                    <select
                      value={form.kelas}
                      onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#D71920]"
                    >
                      <option value="X">Kelas X (Sepuluh)</option>
                      <option value="XI">Kelas XI (Sebelas)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Nama Guru / Pembina Paskibra Sekolah *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.nama_pembimbing}
                      onChange={(e) => setForm({ ...form, nama_pembimbing: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="Nama lengkap pembina/guru"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Alamat Sekolah *</label>
                    <input
                      type="text"
                      required
                      value={form.alamat_sekolah}
                      onChange={(e) => setForm({ ...form, alamat_sekolah: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="Alamat lengkap sekolah"
                    />
                  </div>
                </div>
              </div>

              {/* C. DATA ORANG TUA */}
              <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] shadow-sm p-6 sm:p-7 space-y-5">
                <h2 className="text-lg font-bold text-[#D71920]">C. Data Orang Tua / Wali</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Nama Ayah *</label>
                    <input
                      type="text"
                      required
                      value={form.nama_ayah}
                      onChange={(e) => setForm({ ...form, nama_ayah: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Nama Ibu *</label>
                    <input
                      type="text"
                      required
                      value={form.nama_ibu}
                      onChange={(e) => setForm({ ...form, nama_ibu: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Nomor WhatsApp Orang Tua / Wali *
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.no_whatsapp_ortu}
                      onChange={(e) => setForm({ ...form, no_whatsapp_ortu: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="0812xxxxxxxx"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Alamat Orang Tua *</label>
                    <input
                      type="text"
                      required
                      value={form.alamat_ortu}
                      onChange={(e) => setForm({ ...form, alamat_ortu: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                    />
                  </div>
                </div>
              </div>

              {/* D. DATA KESEHATAN AWAL */}
              <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] shadow-sm p-6 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-[#D71920]">D. Data Kesehatan Awal</h2>
                  <span className="text-xs text-neutral-500">Data dijaga kerahasiaannya oleh panitia kesehatan</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Tinggi Badan (cm) *</label>
                    <input
                      type="number"
                      required
                      min={130}
                      max={220}
                      value={form.tinggi_badan}
                      onChange={(e) => setForm({ ...form, tinggi_badan: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="168"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">Berat Badan (kg) *</label>
                    <input
                      type="number"
                      required
                      min={30}
                      max={150}
                      value={form.berat_badan}
                      onChange={(e) => setForm({ ...form, berat_badan: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="58"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Apakah memiliki gangguan penglihatan? *
                    </label>
                    <select
                      value={form.gangguan_penglihatan}
                      onChange={(e) => setForm({ ...form, gangguan_penglihatan: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#D71920]"
                    >
                      <option value="Tidak">Tidak</option>
                      <option value="Ya">Ya</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Apakah menggunakan kacamata? *
                    </label>
                    <select
                      value={form.menggunakan_kacamata}
                      onChange={(e) => setForm({ ...form, menggunakan_kacamata: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg bg-white focus:outline-none focus:border-[#D71920]"
                    >
                      <option value="Tidak">Tidak</option>
                      <option value="Ya">Ya</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Riwayat kesehatan yang perlu diketahui panitia (opsional jika tidak ada)
                    </label>
                    <textarea
                      rows={2}
                      value={form.riwayat_kesehatan}
                      onChange={(e) => setForm({ ...form, riwayat_kesehatan: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                      placeholder="Contoh: Riwayat asma, cedera, alergi, atau tulis Tidak ada"
                    />
                  </div>
                </div>
              </div>

              {/* E. PERSYARATAN DOKUMEN */}
              <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] shadow-sm p-6 sm:p-7 space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-[#D71920]">E. Unggah Persyaratan Dokumen (Wajib)</h2>
                  <p className="text-xs text-neutral-600 mt-1">
                    Seluruh berkas disimpan terenkripsi/terlindungi di server dan dapat Anda pratinjau sebelum dikirim.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {DOC_SLOTS.map((slot) => {
                    const selected = files[slot.key];
                    const previewUrl = filePreviewUrls[slot.key];
                    const isPdf = selected?.type === 'application/pdf';
                    return (
                      <div
                        key={slot.key}
                        className="border border-red-100 rounded-xl p-4 bg-[#FFF5F5]/40 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-neutral-900">{slot.label} *</p>
                          <p className="text-xs text-neutral-500 mt-0.5">{slot.hint}</p>
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-white border border-red-200 rounded-lg text-xs font-semibold text-[#D71920] hover:bg-red-50 cursor-pointer transition-colors">
                            <Upload className="w-3.5 h-3.5" />
                            <span className="truncate max-w-[170px]">
                              {selected ? selected.name : 'Pilih Berkas'}
                            </span>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,.pdf"
                              className="sr-only"
                              onChange={(e) => handleFileChange(slot.key, e.target.files?.[0] || null)}
                            />
                          </label>

                          {selected && previewUrl && (
                            <button
                              type="button"
                              onClick={() => setPreviewDoc({ label: slot.label, url: previewUrl, isPdf })}
                              className="inline-flex items-center gap-1 px-3 py-2 bg-[#D71920] text-white text-xs font-semibold rounded-lg hover:bg-[#A81117]"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Pratinjau</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* AKUN LOGIN & PERSETUJUAN */}
              <div className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] shadow-sm p-6 sm:p-7 space-y-5">
                <h2 className="text-lg font-bold text-[#D71920]">F. Pembuatan Akun Login & Persetujuan</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Buat Password Akun (Minimal 6 karakter) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Konfirmasi Password *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={form.konfirmasi_password}
                      onChange={(e) => setForm({ ...form, konfirmasi_password: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#D71920]"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-red-100">
                  <label className="flex items-start gap-3 text-sm text-neutral-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.persetujuan_kebenaran}
                      onChange={(e) => setForm({ ...form, persetujuan_kebenaran: e.target.checked })}
                      className="mt-1 w-4 h-4 accent-[#D71920]"
                    />
                    <span>
                      Saya menyatakan bahwa seluruh data dan dokumen yang diisikan serta diunggah adalah benar dan dapat
                      dipertanggungjawabkan.
                    </span>
                  </label>

                  <label className="flex items-start gap-3 text-sm text-neutral-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.persetujuan_ortu}
                      onChange={(e) => setForm({ ...form, persetujuan_ortu: e.target.checked })}
                      className="mt-1 w-4 h-4 accent-[#D71920]"
                    />
                    <span>
                      Orang tua / wali telah mengetahui dan memberikan persetujuan kepada calon peserta untuk mengikuti
                      seluruh tahapan seleksi Paskibra Kecamatan Gunung Sindur.
                    </span>
                  </label>
                </div>

                <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-xs text-neutral-500">
                    Sudah mendaftar sebelumnya?{' '}
                    <Link to="/login" className="font-bold text-[#D71920] underline">
                      Login Peserta di sini
                    </Link>
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3 bg-[#D71920] text-white font-bold text-sm rounded-lg hover:bg-[#A81117] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <span>{submitting ? 'Mengirim Pendaftaran...' : 'Kirim Pendaftaran'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Modal Preview Dokumen */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden border border-red-100 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#D71920] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <h3 className="text-sm font-bold">{previewDoc.label}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="text-xs font-semibold px-3 py-1 bg-white text-[#D71920] rounded-md"
              >
                Tutup
              </button>
            </div>
            <div className="p-4 bg-neutral-50 max-h-[75vh] overflow-auto flex justify-center">
              {previewDoc.isPdf ? (
                <iframe src={previewDoc.url} title={previewDoc.label} className="w-full h-[65vh] rounded border" />
              ) : (
                <img src={previewDoc.url} alt={previewDoc.label} className="max-h-[65vh] object-contain rounded" />
              )}
            </div>
          </div>
        </div>
      )}

      <div className="bg-[#FFF5F5]">
        <WaveSoftRedToRed />
      </div>
    </div>
  );
}
