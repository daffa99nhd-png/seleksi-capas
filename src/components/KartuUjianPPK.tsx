import React from 'react';
import { Printer, ShieldCheck } from 'lucide-react';
import { PaskibraEmblem } from './PaskibraVisuals';
import { ProtectedMedia } from './ProtectedMedia';
import type { DocumentItem, ParticipantProfile, SelectionScore, SelectionStage } from '../types';

interface KartuUjianPPKProps {
  participant: ParticipantProfile;
  documents: DocumentItem[];
  scores: SelectionScore | null;
  stages: SelectionStage[];
}

export function KartuUjianPPK({ participant, documents, scores, stages }: KartuUjianPPKProps) {
  const pasFoto = documents.find((d) => d.doc_type === 'pas_foto');
  const examStage = stages.find((s) => s.tahap_ke === 2) || stages[0];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FFF5F5] border border-red-100 rounded-xl p-4 no-print">
        <div>
          <h2 className="text-base font-bold text-[#D71920]">Kartu Ujian Peserta Seleksi (Kartu Ujian PPK)</h2>
          <p className="text-xs text-neutral-600 mt-0.5">
            Cetak kartu ini (ukuran A4 atau simpan sebagai PDF) dan wajib dibawa saat mengikuti seluruh tahapan seleksi.
          </p>
        </div>
        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#D71920] text-white text-sm font-bold rounded-lg hover:bg-[#A81117] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak Kartu Ujian</span>
        </button>
      </div>

      {/* KARTU UJIAN SIAP CETAK */}
      <div className="bg-white border-2 border-[#D71920] rounded-2xl overflow-hidden shadow-md print-only-card max-w-3xl mx-auto">
        {/* Kop Kartu Resmi Merah Putih */}
        <div className="bg-[#D71920] text-white px-6 py-4 flex items-center justify-between gap-4 border-b-4 border-white">
          <div className="flex items-center gap-3.5">
            <div className="bg-white rounded-full p-1 shrink-0">
              <PaskibraEmblem className="w-12 h-12" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-red-100">
                Panitia Seleksi Calon Paskibra
              </p>
              <h3 className="text-base sm:text-lg font-extrabold leading-tight">
                KECAMATAN GUNUNG SINDUR · KABUPATEN BOGOR
              </h3>
              <p className="text-xs text-red-50 mt-0.5">
                Kartu Tanda Peserta Seleksi Resmi (Kartu Ujian PPK)
              </p>
            </div>
          </div>
          <div className="hidden sm:block text-right shrink-0">
            <p className="text-[10px] uppercase tracking-wider text-red-100">Tahun Seleksi</p>
            <p className="text-xl font-extrabold font-mono tabular-nums">{new Date().getFullYear()}</p>
          </div>
        </div>

        {/* Garis Putih-Merah Dekoratif */}
        <div className="h-1.5 bg-gradient-to-r from-[#D71920] via-red-300 to-[#D71920]" />

        {/* Isi Utama Kartu */}
        <div className="p-6 sm:p-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
            {/* Pas Foto 3x4 */}
            <div className="sm:col-span-4 flex flex-col items-center">
              <div className="w-36 h-44 rounded-lg overflow-hidden border-2 border-[#D71920] bg-[#FFF5F5] shadow-xs">
                {pasFoto ? (
                  <ProtectedMedia
                    docId={pasFoto.id}
                    mimeType={pasFoto.mime_type}
                    alt={`Pas Foto ${participant.nama_lengkap}`}
                    className="w-full h-full object-cover"
                    isCardPhoto
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-[#D71920] font-semibold p-3 text-center">
                    Pas Foto Peserta
                  </div>
                )}
              </div>
              <div className="mt-2.5 text-center space-y-1">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-neutral-500">Nomor Kartu Ujian (No. Regis)</p>
                  <p className="text-sm font-extrabold text-[#D71920] font-mono tabular-nums">
                    {participant.nomor_registrasi}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-neutral-500">No. Urut Pendaftaran</p>
                  <p className="text-xs font-bold text-neutral-900 font-mono tabular-nums">
                    {participant.nomor_registrasi.split('-').pop() || participant.nomor_registrasi}
                  </p>
                </div>
              </div>
            </div>

            {/* Identitas Peserta */}
            <div className="sm:col-span-8 space-y-3">
              <div className="bg-[#FFF5F5] border border-red-100 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-neutral-500">Status Verifikasi Berkas</p>
                  <p className="text-sm font-bold text-[#D71920] flex items-center gap-1.5 mt-0.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>{participant.status_verifikasi_berkas}</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold uppercase text-neutral-500">Ruang / Kelompok</p>
                  <p className="text-sm font-bold text-neutral-900 mt-0.5">
                    {scores?.ruang_ujian || 'Ditentukan Panitia'}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-2 text-xs sm:text-sm border-t border-red-100 pt-3">
                <div className="grid grid-cols-12 gap-2">
                  <dt className="col-span-4 text-neutral-500 font-medium">No. Kartu Ujian</dt>
                  <dd className="col-span-8 font-extrabold text-[#D71920] font-mono tabular-nums">
                    : {participant.nomor_registrasi} (Urut #{participant.nomor_registrasi.split('-').pop()})
                  </dd>
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <dt className="col-span-4 text-neutral-500 font-medium">Nama Lengkap</dt>
                  <dd className="col-span-8 font-bold text-neutral-900 uppercase">: {participant.nama_lengkap}</dd>
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <dt className="col-span-4 text-neutral-500 font-medium">NISN</dt>
                  <dd className="col-span-8 font-mono tabular-nums text-neutral-900">: {participant.nisn}</dd>
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <dt className="col-span-4 text-neutral-500 font-medium">Asal Sekolah</dt>
                  <dd className="col-span-8 font-semibold text-[#D71920]">: {participant.nama_sekolah}</dd>
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <dt className="col-span-4 text-neutral-500 font-medium">Kelas</dt>
                  <dd className="col-span-8 text-neutral-900">: Kelas {participant.kelas}</dd>
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <dt className="col-span-4 text-neutral-500 font-medium">Tempat, Tgl Lahir</dt>
                  <dd className="col-span-8 text-neutral-900">
                    : {participant.tempat_lahir}, {participant.tanggal_lahir}
                  </dd>
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <dt className="col-span-4 text-neutral-500 font-medium">Jenis Kelamin</dt>
                  <dd className="col-span-8 text-neutral-900">: {participant.jenis_kelamin}</dd>
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <dt className="col-span-4 text-neutral-500 font-medium">Lokasi Ujian</dt>
                  <dd className="col-span-8 text-neutral-900">
                    : {scores?.lokasi_ujian || examStage?.lokasi || 'Aula Kecamatan Gunung Sindur'}
                  </dd>
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <dt className="col-span-4 text-neutral-500 font-medium">Jadwal Tes Tulis</dt>
                  <dd className="col-span-8 text-neutral-900">
                    : {examStage?.jadwal_tanggal || 'Sesuai pengumuman panitia'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Tata Tertib & Tanda Tangan */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 pt-4 border-t border-red-100 items-end">
            <div className="sm:col-span-7 bg-[#FFF5F5] border border-red-100 rounded-xl p-3.5 text-[11px] text-neutral-700 space-y-1">
              <p className="font-bold text-[#D71920] uppercase">Tata Tertib Peserta Ujian PPK:</p>
              <p>1. Wajib hadir 30 menit sebelum jadwal pelaksanaan seleksi dimulai.</p>
              <p>2. Membawa Kartu Ujian PPK tercetak dan Kartu Pelajar asli.</p>
              <p>3. Mengenakan pakaian seragam sekolah / olahraga sesuai ketentuan tiap tahap.</p>
            </div>

            <div className="sm:col-span-5 grid grid-cols-2 gap-4 text-center text-[11px] text-neutral-700 pt-2">
              <div>
                <p className="font-semibold">Peserta Seleksi,</p>
                <div className="h-14 border-b border-neutral-300 mx-2" />
                <p className="mt-1 font-bold text-neutral-900 truncate">{participant.nama_lengkap}</p>
              </div>
              <div>
                <p className="font-semibold">Panitia Seleksi,</p>
                <div className="h-14 border-b border-neutral-300 mx-2 flex items-end justify-center pb-1">
                  <span className="text-[10px] font-mono text-[#D71920] font-semibold">TERVERIFIKASI SISTEM</span>
                </div>
                <p className="mt-1 font-bold text-[#D71920]">Kec. Gunung Sindur</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
