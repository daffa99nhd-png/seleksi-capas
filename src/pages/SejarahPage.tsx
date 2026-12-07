import React from 'react';
import { Award, Shield, Star, Users, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { WaveRedToWhite, WaveSoftRedToRed, WaveWhiteToSoftRed } from '../components/PaskibraVisuals';

export function SejarahPage() {
  const { bootstrap } = useAuth();
  const settings = bootstrap?.settings;
  const gallery = bootstrap?.gallery || [];

  const values = [
    {
      title: 'Disiplin',
      desc: 'Ketepatan waktu, kepatuhan terhadap aturan barisan dan tata upacara, serta pengendalian diri dalam setiap tugas.',
      icon: Shield,
    },
    {
      title: 'Tanggung Jawab',
      desc: 'Kesadaran penuh menjaga amanah pengibaran dan penurunan Sang Saka Merah Putih dengan persiapan terbaik.',
      icon: Award,
    },
    {
      title: 'Nasionalisme',
      desc: 'Kecintaan mendalam terhadap tanah air, Pancasila, UUD 1945, Bhinneka Tunggal Ika, dan keutuhan NKRI.',
      icon: Star,
    },
    {
      title: 'Kepemimpinan',
      desc: 'Keteladanan sikap, keberanian mengambil keputusan yang tepat, serta kemampuan menggerakkan rekan satu regu.',
      icon: Compass,
    },
    {
      title: 'Persaudaraan',
      desc: 'Ikatan kebersamaan lintas sekolah se-Kecamatan Gunung Sindur yang saling menghormati dan mendukung.',
      icon: Users,
    },
  ];

  const indoParagraphs = (settings?.sejarah_indonesia || '').split('\n').filter((p) => p.trim().length > 0);
  const gsParagraphs = (settings?.sejarah_gunung_sindur || '').split('\n').filter((p) => p.trim().length > 0);

  return (
    <div className="bg-white">
      {/* Header Merah */}
      <section className="bg-gradient-to-br from-[#D71920] to-[#A81117] text-white pt-12 pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-red-100">
            Arsip & Nilai Kebangsaan
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold mt-2 leading-tight">
            Sejarah Paskibra Kecamatan Gunung Sindur
          </h1>
          <p className="mt-3 text-base text-red-50 max-w-2xl leading-relaxed">
            Jejak pengabdian Pasukan Pengibar Bendera Pusaka dari tingkat nasional hingga pembinaan generasi muda di
            Kecamatan Gunung Sindur, Kabupaten Bogor.
          </p>
        </div>
        <div className="mt-8">
          <WaveRedToWhite />
        </div>
      </section>

      {/* Kolom Editorial Sejarah */}
      <section className="py-12 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* 1. Sejarah Nasional */}
          <article className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D71920]">
              01. Akar Sejarah Nasional
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#D71920]">
              Terbentuknya Paskibraka di Indonesia
            </h2>
            <div className="font-serif text-neutral-800 text-base sm:text-[17px] leading-[1.85] space-y-4">
              {indoParagraphs.map((para, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 0
                      ? 'first-letter:text-5xl first-letter:font-bold first-letter:text-[#D71920] first-letter:float-left first-letter:mr-3 first-letter:mt-1'
                      : ''
                  }
                >
                  {para}
                </p>
              ))}
            </div>
          </article>

          <hr className="border-red-100" />

          {/* 2. Perkembangan Tingkat Kecamatan & Peran HUT RI */}
          <article className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#D71920]">
              02. Perkembangan Wilayah & Tugas Utama
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#D71920]">
              Paskibra Tingkat Kecamatan & Peran Upacara HUT Kemerdekaan RI
            </h2>
            <div className="font-serif text-neutral-800 text-base sm:text-[17px] leading-[1.85] space-y-4">
              <p>
                Penyelenggaraan Paskibra di tingkat kecamatan merupakan bagian penting dari kaderisasi kepemimpinan
                pelajar di daerah. Setiap tahun, pelajar pilihan dari SMA, SMK, MA, serta pesantren tingkat menengah
                atas diseleksi dan dibina secara terpadu untuk bertugas pada upacara tingkat kecamatan.
              </p>
              <p>
                Peran utama Paskibra adalah melaksanakan pengibaran dan penurunan Bendera Negara Sang Saka Merah Putih
                pada Upacara Peringatan Hari Ulang Tahun Kemerdekaan Republik Indonesia tanggal 17 Agustus. Selain
                bertugas di lapangan upacara, anggota Paskibra juga dipersiapkan menjadi teladan kedisiplinan di sekolah
                dan lingkungan masyarakat.
              </p>
            </div>
          </article>

          <hr className="border-red-100" />

          {/* 3. Sejarah Lokal Gunung Sindur (Dapat Diedit Admin) */}
          <article className="bg-[#FFF5F5] border border-red-100 rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D71920]">
                03. Arsip Resmi Kecamatan Gunung Sindur
              </p>
              <span className="text-xs text-neutral-500">Dikelola langsung oleh Administrator Panitia</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#D71920]">
              Sejarah & Perkembangan Paskibra Kecamatan Gunung Sindur
            </h2>
            <div className="font-serif text-neutral-800 text-base sm:text-[17px] leading-[1.85] space-y-4">
              {gsParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </article>
        </div>
      </section>

      <WaveWhiteToSoftRed />

      {/* Nilai-Nilai yang Ditanamkan */}
      <section className="bg-[#FFF5F5] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div>
            <div className="max-w-2xl mb-8">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D71920]">Karakter Paskibra</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#D71920] mt-1">
                Lima Nilai Utama Pembinaan Paskibra
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
              {values.map((val) => {
                const Icon = val.icon;
                return (
                  <div
                    key={val.title}
                    className="bg-white rounded-xl p-5 border border-red-100 border-t-2 border-t-[#D71920] shadow-sm"
                  >
                    <Icon className="w-6 h-6 text-[#D71920]" />
                    <h3 className="text-base font-bold text-neutral-900 mt-3">{val.title}</h3>
                    <p className="text-xs text-neutral-600 mt-2 leading-relaxed">{val.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Galeri Dokumentasi Kegiatan */}
          <div>
            <div className="max-w-2xl mb-8">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D71920]">Dokumentasi Kegiatan</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#D71920] mt-1">
                Galeri Kegiatan & Pembinaan Paskibra
              </h2>
            </div>

            {gallery.length === 0 ? (
              <div className="bg-white rounded-xl border border-red-100 p-8 text-center text-sm text-neutral-500">
                Dokumentasi kegiatan belum ditambahkan oleh administrator.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {gallery.map((item) => (
                  <figure
                    key={item.id}
                    className="bg-white rounded-xl overflow-hidden border border-red-100 shadow-sm flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-red-50 overflow-hidden">
                      <img
                        src={item.image_url}
                        alt={item.judul}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <figcaption className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-mono text-[#D71920] font-semibold">Dokumentasi · {item.tahun}</p>
                        <h3 className="text-sm font-bold text-neutral-900 mt-1">{item.judul}</h3>
                        <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">{item.deskripsi}</p>
                      </div>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <WaveSoftRedToRed />
    </div>
  );
}
