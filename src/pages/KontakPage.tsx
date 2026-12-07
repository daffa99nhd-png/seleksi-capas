import React from 'react';
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { WaveRedToWhite, WaveSoftRedToRed } from '../components/PaskibraVisuals';

export function KontakPage() {
  const { bootstrap } = useAuth();
  const s = bootstrap?.settings;

  const rawWa = (s?.sekretariat_whatsapp || '').replace(/[^0-9]/g, '');
  const waHref = rawWa
    ? `https://wa.me/${rawWa.startsWith('0') ? '62' + rawWa.slice(1) : rawWa}?text=${encodeURIComponent(
        'Halo Panitia Seleksi Calon Paskibra Kecamatan Gunung Sindur, saya ingin menanyakan informasi pendaftaran.',
      )}`
    : '';

  const safeMapEmbed =
    s?.sekretariat_maps_url && s.sekretariat_maps_url.startsWith('https://')
      ? s.sekretariat_maps_url
      : 'https://www.google.com/maps?q=Kecamatan+Gunung+Sindur,+Kabupaten+Bogor,+Jawa+Barat&output=embed';

  return (
    <div className="bg-white">
      <section className="bg-gradient-to-br from-[#D71920] to-[#A81117] text-white pt-12 pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-red-100">Pusat Layanan Peserta</p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold mt-2">
            Kontak & Alamat Panitia
          </h1>
          <p className="mt-3 text-base text-red-50 max-w-2xl leading-relaxed">
            {s?.sekretariat_nama || 'Panitia Seleksi Calon Paskibra Kecamatan Gunung Sindur'} ·{' '}
            {s?.sekretariat_wilayah || 'Kecamatan Gunung Sindur, Kabupaten Bogor, Jawa Barat'}
          </p>
        </div>
        <div className="mt-8">
          <WaveRedToWhite />
        </div>
      </section>

      <section className="py-12 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Informasi Sekretariat */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-red-100 border-t-2 border-t-[#D71920] shadow-sm p-6 sm:p-7 space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#D71920]">
                {s?.sekretariat_nama || 'Panitia Seleksi Calon Paskibra Kecamatan Gunung Sindur'}
              </h2>
              <p className="text-sm text-neutral-600 mt-1">
                {s?.sekretariat_wilayah || 'Kecamatan Gunung Sindur, Kabupaten Bogor, Jawa Barat'}
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#D71920] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-neutral-900">Alamat Sekretariat Panitia</p>
                  <p className="text-neutral-600 mt-0.5 leading-relaxed">
                    {s?.sekretariat_alamat || 'Silakan atur alamat resmi melalui Dashboard Administrator.'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#D71920] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-neutral-900">Nomor WhatsApp Panitia</p>
                  <p className="text-neutral-600 mt-0.5 font-mono tabular-nums">
                    {s?.sekretariat_whatsapp || 'Belum diatur oleh administrator panitia'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#D71920] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-neutral-900">Email Resmi Panitia</p>
                  <p className="text-neutral-600 mt-0.5">
                    {s?.sekretariat_email || 'Belum diatur oleh administrator panitia'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#D71920] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-neutral-900">Jam Pelayanan</p>
                  <p className="text-neutral-600 mt-0.5">
                    {s?.sekretariat_jam || 'Senin – Jumat, 08.00 – 15.00 WIB'}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-red-100 space-y-2.5">
              {waHref ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#D71920] text-white font-bold text-sm rounded-lg hover:bg-[#A81117] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Hubungi Melalui WhatsApp</span>
                </a>
              ) : (
                <div className="bg-[#FFF5F5] border border-red-100 rounded-lg p-3 text-xs text-neutral-600">
                  Tombol WhatsApp langsung akan aktif otomatis setelah nomor WhatsApp resmi panitia diisi melalui Dashboard
                  Administrator.
                </div>
              )}

              {s?.sekretariat_maps_link && s.sekretariat_maps_link.startsWith('https://') && (
                <a
                  href={s.sekretariat_maps_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-[#D71920] border border-red-200 font-semibold text-sm rounded-lg hover:bg-red-50 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Buka Lokasi di Google Maps</span>
                </a>
              )}
            </div>
          </div>

          {/* Peta Lokasi Sekretariat */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-red-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-red-100 bg-[#FFF5F5] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#D71920]">Peta Wilayah Kecamatan Gunung Sindur</h2>
              <span className="text-xs text-neutral-500">Kabupaten Bogor</span>
            </div>
            <div className="aspect-[16/10] w-full bg-red-50">
              <iframe
                title="Peta Lokasi Sekretariat Paskibra Kecamatan Gunung Sindur"
                src={safeMapEmbed}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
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
