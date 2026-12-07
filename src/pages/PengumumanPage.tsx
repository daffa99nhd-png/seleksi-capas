import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, Clock, Search, ShieldAlert, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { WaveRedToWhite, WaveSoftRedToRed } from '../components/PaskibraVisuals';

interface PublicResultRow {
  nama_lengkap: string;
  nomor_registrasi: string;
  nama_sekolah: string;
  status_akhir: 'LOLOS' | 'TIDAK_LOLOS' | 'MENUNGGU_HASIL';
  pesan_panitia: string;
}

export function PengumumanPage() {
  const { bootstrap } = useAuth();
  const announcements = bootstrap?.announcements || [];

  const [tab, setTab] = useState<'berita' | 'hasil'>('berita');
  const [query, setQuery] = useState('');
  const [loadingResults, setLoadingResults] = useState(false);
  const [resultsPublished, setResultsPublished] = useState(false);
  const [results, setResults] = useState<PublicResultRow[]>([]);
  const [resultMessage, setResultMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function loadResults() {
      setLoadingResults(true);
      try {
        const res = await apiFetch<{ published: boolean; results: PublicResultRow[]; message?: string }>(
          `/api/public/results?q=${encodeURIComponent(query)}`,
        );
        if (!active) return;
        setResultsPublished(res.published);
        setResults(res.results || []);
        setResultMessage(res.message || '');
      } catch {
        // ignore
      } finally {
        if (active) setLoadingResults(false);
      }
    }
    loadResults();
    return () => {
      active = false;
    };
  }, [query]);

  return (
    <div className="bg-white">
      <section className="bg-gradient-to-br from-[#D71920] to-[#A81117] text-white pt-12 pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-red-100">Informasi Resmi Panitia</p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold mt-2">
            Pengumuman & Hasil Seleksi
          </h1>
          <p className="mt-3 text-base text-red-50 max-w-2xl leading-relaxed">
            Pantau informasi resmi panitia dan daftar kelulusan seleksi Paskibra Kecamatan Gunung Sindur. Data kesehatan
            pribadi peserta tidak ditampilkan secara publik.
          </p>

          <div className="mt-6 inline-flex p-1 bg-[#A81117] rounded-lg border border-white/25">
            <button
              type="button"
              onClick={() => setTab('berita')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                tab === 'berita' ? 'bg-white text-[#D71920]' : 'text-white hover:bg-white/10'
              }`}
            >
              Pengumuman Panitia ({announcements.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('hasil')}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                tab === 'hasil' ? 'bg-white text-[#D71920]' : 'text-white hover:bg-white/10'
              }`}
            >
              Pengumuman Hasil Akhir
            </button>
          </div>
        </div>

        <div className="mt-8">
          <WaveRedToWhite />
        </div>
      </section>

      <section className="py-12 bg-white min-h-[420px]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {tab === 'berita' ? (
            <div className="space-y-6">
              {announcements.length === 0 ? (
                <div className="bg-[#FFF5F5] border border-red-100 rounded-xl p-10 text-center text-sm text-neutral-600">
                  Belum ada pengumuman yang diterbitkan saat ini.
                </div>
              ) : (
                announcements.map((item) => (
                  <article
                    key={item.id}
                    className="bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] shadow-sm p-6 sm:p-7"
                  >
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span className="font-bold text-[#D71920]">{item.kategori}</span>
                      <span aria-hidden="true">·</span>
                      <time className="font-mono tabular-nums">{item.tanggal_publish}</time>
                    </div>
                    <h2 className="text-xl font-bold text-neutral-900 mt-2">{item.judul}</h2>
                    <div className="mt-3 text-sm text-neutral-700 leading-relaxed whitespace-pre-line">
                      {item.isi}
                    </div>
                  </article>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-[#FFF5F5] border border-red-100 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-[#D71920] shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm text-neutral-700">
                    Untuk melihat nilai per tahapan secara rinci dan keterangan khusus pribadi, silakan{' '}
                    <Link to="/login" className="font-bold text-[#D71920] underline">
                      Login ke Dashboard Peserta
                    </Link>
                    .
                  </p>
                </div>

                {resultsPublished && (
                  <div className="relative w-full sm:w-72 shrink-0">
                    <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Cari nama, no. reg, sekolah..."
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-red-200 rounded-lg focus:outline-none focus:border-[#D71920]"
                    />
                  </div>
                )}
              </div>

              {!resultsPublished ? (
                <div className="bg-white border border-red-100 rounded-2xl shadow-sm p-10 text-center space-y-3">
                  <Award className="w-10 h-10 text-[#D71920] mx-auto" />
                  <h2 className="text-xl font-bold text-[#D71920]">Hasil Akhir Seleksi Belum Diumumkan</h2>
                  <p className="text-sm text-neutral-600 max-w-md mx-auto">
                    {resultMessage ||
                      'Panitia seleksi masih memproses penilaian tahapan. Silakan login ke Dashboard Peserta untuk memantau progres tiap tahapan.'}
                  </p>
                </div>
              ) : loadingResults ? (
                <div className="py-12 text-center text-sm text-neutral-500">Memuat daftar hasil seleksi...</div>
              ) : results.length === 0 ? (
                <div className="bg-white border border-red-100 rounded-xl p-8 text-center text-sm text-neutral-600">
                  Data hasil seleksi tidak ditemukan untuk kata kunci tersebut.
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-red-100 shadow-sm overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FFF5F5] border-b border-red-100 text-xs font-bold text-[#D71920] uppercase">
                        <th className="py-3.5 px-4">No. Registrasi</th>
                        <th className="py-3.5 px-4">Nama Peserta</th>
                        <th className="py-3.5 px-4">Asal Sekolah</th>
                        <th className="py-3.5 px-4">Status Kelulusan</th>
                        <th className="py-3.5 px-4">Informasi & Pesan Panitia</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-red-50 text-sm">
                      {results.map((r) => (
                        <tr key={r.nomor_registrasi} className="hover:bg-[#FFF5F5]/60">
                          <td className="py-3.5 px-4 font-mono text-xs font-semibold text-neutral-900 tabular-nums whitespace-nowrap">
                            {r.nomor_registrasi}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-neutral-900">{r.nama_lengkap}</td>
                          <td className="py-3.5 px-4 text-neutral-700">{r.nama_sekolah}</td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {r.status_akhir === 'LOLOS' ? (
                              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>LOLOS</span>
                              </span>
                            ) : r.status_akhir === 'TIDAK_LOLOS' ? (
                              <span className="inline-flex items-center gap-1.5 font-bold text-[#D71920]">
                                <XCircle className="w-4 h-4" />
                                <span>TIDAK LOLOS</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                                <Clock className="w-4 h-4" />
                                <span>MENUNGGU HASIL</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-neutral-600 max-w-xs">
                            {r.pesan_panitia ||
                              (r.status_akhir === 'LOLOS'
                                ? 'Selamat, silakan pantau Dashboard Peserta untuk jadwal daftar ulang dan latihan.'
                                : r.status_akhir === 'TIDAK_LOLOS'
                                  ? 'Terima kasih telah berpartisipasi dalam seleksi Calon Paskibra Kecamatan Gunung Sindur.'
                                  : 'Penilaian sedang difinalisasi panitia.')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="bg-[#FFF5F5]">
        <WaveSoftRedToRed />
      </div>
    </div>
  );
}
