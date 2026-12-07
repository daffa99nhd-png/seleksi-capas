import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Lock, MapPin, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { WaveRedToWhite, WaveSoftRedToRed } from '../components/PaskibraVisuals';

export function TahapanSeleksiPage() {
  const { bootstrap } = useAuth();
  const stages = bootstrap?.stages || [];

  return (
    <div className="bg-white">
      <section className="bg-gradient-to-br from-[#D71920] to-[#A81117] text-white pt-12 pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-red-100">
            Panduan Resmi Seleksi
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold mt-2">
            Tahapan Seleksi Calon Paskibra
          </h1>
          <p className="mt-3 text-base text-red-50 max-w-2xl leading-relaxed">
            Seluruh calon anggota Paskibra Kecamatan Gunung Sindur wajib mengikuti enam tahapan seleksi berjenjang yang
            jadwal dan ketentuannya ditetapkan secara resmi oleh panitia.
          </p>
        </div>
        <div className="mt-8">
          <WaveRedToWhite />
        </div>
      </section>

      {/* Timeline Vertikal Merah Putih */}
      <section className="py-12 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative space-y-8 before:absolute before:left-5 sm:before:left-6 before:top-4 before:bottom-4 before:w-0.5 before:bg-red-200">
            {stages.map((stage) => (
              <div key={stage.id} className="relative pl-14 sm:pl-16">
                <div className="absolute left-0 top-1 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#D71920] text-white font-bold font-mono flex items-center justify-center shadow-sm border-4 border-white">
                  0{stage.tahap_ke}
                </div>

                <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-6 sm:p-7 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#D71920] font-mono">
                      {stage.subjudul}
                    </span>
                    <span className="text-xs text-neutral-500 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#D71920]" />
                      <span>{stage.jadwal_tanggal}</span>
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-bold text-[#D71920]">{stage.judul}</h2>

                  <div className="flex items-start gap-2 text-sm text-neutral-700 bg-[#FFF5F5] px-4 py-2.5 rounded-lg border border-red-100">
                    <MapPin className="w-4 h-4 text-[#D71920] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">Lokasi Pelaksanaan: </span>
                      <span>{stage.lokasi}</span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-neutral-900 mb-2.5">Materi & Aspek Pengujian:</h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {stage.materi.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-neutral-700">
                          <CheckCircle2 className="w-4 h-4 text-[#D71920] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-red-100 text-xs text-neutral-600 leading-relaxed flex items-start gap-2">
                    {stage.tahap_ke === 3 && <Lock className="w-4 h-4 text-[#D71920] shrink-0 mt-0.5" />}
                    <p>
                      <strong className="text-neutral-800">Ketentuan: </strong>
                      {stage.ketentuan}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 bg-[#FFF5F5] border border-red-100 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div>
              <h3 className="text-lg font-bold text-[#D71920]">Siap Mengikuti Seleksi?</h3>
              <p className="text-sm text-neutral-700 mt-1">
                Lengkapi formulir pendaftaran dan cetak Kartu Ujian PPK Anda melalui Dashboard Peserta.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/pendaftaran"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D71920] text-white text-sm font-semibold rounded-lg hover:bg-[#A81117] transition-colors whitespace-nowrap"
              >
                <span>Daftar Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#D71920] border border-red-200 text-sm font-semibold rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap"
              >
                <span>Login Peserta</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="bg-[#FFF5F5]">
        <WaveSoftRedToRed />
      </div>
    </div>
  );
}
