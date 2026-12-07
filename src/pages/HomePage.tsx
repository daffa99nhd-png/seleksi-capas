import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  WaveRedToWhite,
  WaveSoftRedToRed,
  WaveWhiteToSoftRed,
} from '../components/PaskibraVisuals';

const HONOR_PHOTOS = [
  {
    src: '/assets/aistudio/WhatsApp_Image_2026-12-06_at_19.23.06_d29ee6c2.jpeg',
    alt: 'Pasukan Pengibar Bendera Pusaka Kecamatan Gunung Sindur dalam formasi lapangan upacara',
    caption: 'Pasukan Pengibar Bendera Pusaka · Kecamatan Gunung Sindur',
  },
  {
    src: '/assets/aistudio/WhatsApp_Image_2026-12-06_at_19.23.03_3c17b4e9.jpeg',
    alt: 'Kebersamaan Paskibra dan Pembina Kecamatan Gunung Sindur di lapangan upacara',
    caption: 'Kebersamaan & Kekompakan Paskibra · Kecamatan Gunung Sindur',
  },
];

export function HomePage() {
  const { bootstrap, user } = useAuth();
  const [honorIdx, setHonorIdx] = useState(0);
  const settings = bootstrap?.settings;
  const announcements = bootstrap?.announcements || [];
  const stages = bootstrap?.stages || [];
  const schools = bootstrap?.schools || [];
  const counts = bootstrap?.counts;

  const statusPortal = settings?.status_pendaftaran_portal || 'DIBUKA';
  const statusLabel =
    statusPortal === 'DIBUKA'
      ? 'Pendaftaran Dibuka'
      : statusPortal === 'BELUM_DIBUKA'
        ? 'Belum Dibuka'
        : 'Pendaftaran Ditutup';

  const requirements = (settings?.persyaratan_umum || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="bg-white">
      {/* HERO SECTION: MERAH DENGAN AKSEN PUTIH & ANIMASI BENDERA */}
      <section className="relative bg-gradient-to-br from-[#D71920] via-[#C6151B] to-[#A81117] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            {/* Kolom Kiri: Identitas & CTA */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-3.5">
                <div className="flex items-center gap-2 shrink-0">
                  <div className="bg-white rounded-full p-1 shadow-sm shrink-0 overflow-hidden flex items-center justify-center">
                    <img
                      src="/assets/aistudio/WhatsApp_Image_2026-12-06_at_20.36.58_d96a4ee2.jpeg"
                      alt="Logo Pasukan Pengibar Bendera"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 object-contain rounded-full"
                    />
                  </div>
                  <div className="bg-white rounded-full p-1 shadow-sm shrink-0 overflow-hidden flex items-center justify-center">
                    <img
                      src="/assets/aistudio/WhatsApp_Image_2026-12-06_at_20.53.03_b4f40c26.jpeg"
                      alt="Logo Purna Paskibra Kecamatan Gunung Sindur"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 object-cover rounded-full"
                    />
                  </div>
                </div>
                <div className="text-sm leading-snug">
                  <p className="font-bold tracking-wide text-white">
                    WEBSITE PENDAFTARAN CALON PASKIBRA KECAMATAN GUNUNG SINDUR
                  </p>
                  <p className="text-red-100">
                    Kecamatan Gunung Sindur · Kabupaten Bogor, Jawa Barat
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.1] text-white">
                  Segera Daftarkan Diri
                </h1>
                <p className="text-base sm:text-lg text-red-50 leading-relaxed max-w-2xl">
                  Seleksi Calon Pasukan Pengibar Bendera Kecamatan Gunung Sindur Kabupaten Bogor. Menjunjung Tinggi Nilai-Nilai Pancasila Bangkitkan Semangat Jiwa Pemuda Berprestasi Melalui Paskibra
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/pendaftaran"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-[#D71920] font-bold text-sm rounded-lg hover:bg-red-50 transition-colors shadow-sm whitespace-nowrap shrink-0"
                >
                  <span>Daftar Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to={user ? (user.role === 'admin' ? '/dashboard/admin' : '/dashboard/peserta') : '/login'}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#A81117] text-white border border-white/40 font-semibold text-sm rounded-lg hover:bg-[#930E14] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{user ? 'Masuk Dashboard' : 'Login Peserta'}</span>
                </Link>

                <Link
                  to="/tahapan-seleksi"
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-white font-semibold text-sm underline underline-offset-4 decoration-white/60 hover:decoration-white whitespace-nowrap shrink-0"
                >
                  <span>Pelajari Tahapan Seleksi</span>
                </Link>
              </div>

              {/* Info Ringkas Status & Bendera */}
              <div className="pt-4 border-t border-white/20 flex flex-wrap items-center justify-between gap-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 text-sm">
                  <div>
                    <p className="text-red-100 text-xs">Status</p>
                    <p className="font-bold text-white mt-0.5 flex items-center gap-1.5">
                      {statusPortal === 'DIBUKA' ? (
                        <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                      ) : (
                        <Lock className="w-4 h-4 text-red-200 shrink-0" />
                      )}
                      <span>{statusLabel}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-red-100 text-xs">Periode Pendaftaran</p>
                    <p className="font-bold text-white mt-0.5">
                      {settings?.periode_pendaftaran || '15 Maret – 30 April 2026'}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-red-100 text-xs">Rangkaian Seleksi</p>
                    <p className="font-bold text-white mt-0.5 font-mono tabular-nums">
                      {stages.length || 6} Tahapan Resmi
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Foto Hero Kegiatan Paskibra (Dokumentasi Kehormatan) */}
            <div className="lg:col-span-5 flex">
              <div className="relative w-full min-h-[280px] lg:h-full rounded-2xl overflow-hidden border-2 border-white/30 shadow-xl bg-[#A81117]">
                <img
                  src={HONOR_PHOTOS[honorIdx].src}
                  alt={HONOR_PHOTOS[honorIdx].alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#990F15]/85 via-transparent to-transparent pointer-events-none" />

                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHonorIdx((prev) => (prev - 1 + HONOR_PHOTOS.length) % HONOR_PHOTOS.length)}
                    className="w-8 h-8 rounded-full bg-white/90 text-[#D71920] flex items-center justify-center hover:bg-white transition-colors shadow-sm cursor-pointer"
                    aria-label="Foto dokumentasi kehormatan sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setHonorIdx((prev) => (prev + 1) % HONOR_PHOTOS.length)}
                    className="w-8 h-8 rounded-full bg-white/90 text-[#D71920] flex items-center justify-center hover:bg-white transition-colors shadow-sm cursor-pointer"
                    aria-label="Foto dokumentasi kehormatan berikutnya"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="absolute bottom-0 inset-x-0 p-5 text-white flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold tracking-wider uppercase text-red-100">
                      Dokumentasi Kehormatan
                    </p>
                    <p className="text-sm font-semibold mt-0.5 font-['Plus_Jakarta_Sans']">
                      Pasukan Pengibar Bendera Bersama Purna Kecamatan Gunung Sindur Sukses Melaksanakan HUT 81 RI Yang di laksanakan di Desa Pabuaran Gunung Sindur
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 pb-1">
                    {HONOR_PHOTOS.map((photo, idx) => (
                      <button
                        key={photo.src}
                        type="button"
                        onClick={() => setHonorIdx(idx)}
                        aria-label={`Tampilkan foto ${idx + 1}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          honorIdx === idx ? 'w-5 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <WaveRedToWhite />
      </section>

      {/* SECTION PUTIH: RINGKASAN METRIK & SEKOLAH PESERTA */}
      <section className="bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-xl p-5 border border-red-100 border-t-2 border-t-[#D71920] shadow-sm">
              <div className="flex items-center justify-between text-[#D71920]">
                <span className="text-xs font-semibold uppercase tracking-wide">Periode Pendaftaran</span>
                <Calendar className="w-4 h-4" />
              </div>
              <p className="mt-2.5 text-lg font-bold text-neutral-900">
                {settings?.periode_pendaftaran || '15 Maret – 30 April 2026'}
              </p>
              <p className="mt-1 text-xs text-neutral-500">Status: {statusLabel}</p>
            </div>

            <div className="bg-white rounded-xl p-5 border border-red-100 border-t-2 border-t-[#D71920] shadow-sm">
              <div className="flex items-center justify-between text-[#D71920]">
                <span className="text-xs font-semibold uppercase tracking-wide">Tahapan Seleksi</span>
                <ClipboardCheck className="w-4 h-4" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-neutral-900 font-mono tabular-nums">
                {stages.length || 6} Tahap
              </p>
              <p className="mt-1 text-xs text-neutral-500">Administrasi, Tes Tulis, Parade, PBB, Samapta & Wawancara</p>
            </div>

            <div className="bg-white rounded-xl p-5 border border-red-100 border-t-2 border-t-[#D71920] shadow-sm">
              <div className="flex items-center justify-between text-[#D71920]">
                <span className="text-xs font-semibold uppercase tracking-wide">Total Pendaftar</span>
                <Users className="w-4 h-4" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-neutral-900 font-mono tabular-nums">
                {counts?.totalPendaftar ?? 0} Peserta
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                {counts?.terverifikasi ?? 0} berkas telah terverifikasi
              </p>
            </div>

            <div className="bg-white rounded-xl p-5 border border-red-100 border-t-2 border-t-[#D71920] shadow-sm">
              <div className="flex items-center justify-between text-[#D71920]">
                <span className="text-xs font-semibold uppercase tracking-wide">Sekolah Mitra Wilayah</span>
                <ShieldCheck className="w-4 h-4" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-neutral-900 font-mono tabular-nums">
                {schools.length || 5}+ Sekolah
              </p>
              <p className="mt-1 text-xs text-neutral-500">SMA / SMK / MA & Pondok Pesantren</p>
            </div>
          </div>

          {/* Daftar Sekolah Gunung Sindur */}
          <div className="mt-10 bg-white rounded-2xl border border-red-100 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-red-100">
              <div>
                <h2 className="text-xl font-bold text-[#D71920]">Sekolah Tujuan Rekrutmen Gunung Sindur</h2>
                <p className="text-sm text-neutral-600 mt-1">
                  Pelajar tingkat SLTA dari sekolah di wilayah Kecamatan Gunung Sindur dapat mendaftar secara daring.
                </p>
              </div>
              <Link
                to="/pendaftaran"
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#D71920] text-white text-sm font-semibold rounded-lg hover:bg-[#A81117] transition-colors whitespace-nowrap shrink-0 self-start"
              >
                <span>Buka Formulir</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-4">
              {schools.map((school) => (
                <div
                  key={school}
                  className="bg-[#FFF5F5] border border-red-100 rounded-lg px-3.5 py-3 text-center flex items-center justify-center"
                >
                  <span className="text-xs font-bold text-[#D71920] tracking-wide">{school}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Persyaratan Peserta */}
          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D71920]">Ketentuan Panitia</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#D71920]">
                Informasi Persyaratan Calon Paskibra
              </h2>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Calon peserta wajib memenuhi seluruh persyaratan administrasi, kesehatan awal, serta memperoleh izin
                tertulis dari orang tua/wali dan pembina sekolah.
              </p>
              <div className="pt-2">
                <Link
                  to="/sejarah"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D71920] hover:underline underline-offset-4"
                >
                  <span>Pelajari Sejarah & Nilai Paskibra</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-red-100 shadow-sm p-6 sm:p-7">
              <ul className="space-y-4">
                {requirements.map((req, idx) => (
                  <li key={idx} className="flex items-start gap-3.5">
                    <span className="w-6 h-6 rounded-full bg-[#D71920] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 font-mono tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="text-sm text-neutral-800 leading-relaxed">{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <WaveWhiteToSoftRed />

      {/* SECTION MERAH LEMBUT: TAHAPAN SELEKSI & PENGUMUMAN TERBARU */}
      <section className="bg-[#FFF5F5] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          {/* Tahapan Seleksi Ringkas */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#D71920]">Alur Seleksi Resmi</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#D71920] mt-1">
                  Enam Tahapan Seleksi Calon Paskibra
                </h2>
              </div>
              <Link
                to="/tahapan-seleksi"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#D71920] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                <span>Lihat Rincian Materi & Jadwal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {stages.map((stage) => (
                <div
                  key={stage.id}
                  className="bg-white rounded-xl p-5 border border-red-100 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs font-bold text-[#D71920] font-mono">{stage.subjudul}</p>
                    <h3 className="text-base font-bold text-neutral-900 mt-1.5 leading-snug">{stage.judul}</h3>
                    <p className="text-xs text-neutral-500 mt-2 leading-relaxed">{stage.jadwal_tanggal}</p>
                  </div>
                  <p className="mt-4 pt-3 border-t border-red-50 text-xs font-medium text-[#D71920]">
                    {stage.materi.length} Poin Pengujian
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Pengumuman Terbaru */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#D71920]">Papan Informasi Panitia</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#D71920] mt-1">
                  Pengumuman & Informasi Terbaru
                </h2>
              </div>
              <Link
                to="/pengumuman"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#D71920] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                <span>Semua Pengumuman & Hasil Seleksi</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {announcements.slice(0, 4).map((item) => (
                <article
                  key={item.id}
                  className="bg-white rounded-xl p-6 border border-red-100 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span className="font-semibold text-[#D71920]">{item.kategori}</span>
                      <span aria-hidden="true">·</span>
                      <time className="font-mono tabular-nums">{item.tanggal_publish}</time>
                    </div>
                    <h3 className="text-lg font-bold text-neutral-900 mt-2 leading-snug">{item.judul}</h3>
                    <p className="text-sm text-neutral-600 mt-2 leading-relaxed">{item.ringkasan}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-red-50">
                    <Link
                      to="/pengumuman"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D71920] hover:underline"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Baca Selengkapnya</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <WaveSoftRedToRed />
    </div>
  );
}
