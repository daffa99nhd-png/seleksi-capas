import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Footer() {
  const { bootstrap } = useAuth();
  const settings = bootstrap?.settings;

  return (
    <footer className="bg-[#D71920] text-white no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-12-06_at_20.53.03_b4f40c26.jpeg"
                alt="Logo Purna Paskibra Kecamatan Gunung Sindur"
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover shrink-0 bg-white p-0.5 shadow-xs"
              />
              <div>
                <p className="font-bold text-base leading-tight">Paskibra Kecamatan Gunung Sindur</p>
                <p className="text-xs text-red-100">Kabupaten Bogor, Jawa Barat</p>
              </div>
            </div>
            <p className="text-sm text-red-50 leading-relaxed max-w-sm">
              Portal resmi seleksi dan pembinaan calon Pasukan Pengibar Bendera Pusaka tingkat Kecamatan Gunung Sindur.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold tracking-wide uppercase text-red-100 mb-4">Tautan Portal</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/sejarah" className="text-white/90 hover:text-white underline-offset-4 hover:underline">
                  Sejarah Paskibra Gunung Sindur
                </Link>
              </li>
              <li>
                <Link to="/tahapan-seleksi" className="text-white/90 hover:text-white underline-offset-4 hover:underline">
                  Tahapan Seleksi 6 Fase
                </Link>
              </li>
              <li>
                <Link to="/pendaftaran" className="text-white/90 hover:text-white underline-offset-4 hover:underline">
                  Formulir Pendaftaran Peserta
                </Link>
              </li>
              <li>
                <Link to="/pengumuman" className="text-white/90 hover:text-white underline-offset-4 hover:underline">
                  Pengumuman Hasil Seleksi
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold tracking-wide uppercase text-red-100 mb-4">Akses & Sekretariat</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/login" className="text-white/90 hover:text-white underline-offset-4 hover:underline">
                  Login Peserta & Cetak Kartu Ujian
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="text-white/90 hover:text-white underline-offset-4 hover:underline">
                  Portal Administrator Panitia
                </Link>
              </li>
              <li>
                <Link to="/kontak" className="text-white/90 hover:text-white underline-offset-4 hover:underline">
                  Kontak & Lokasi Sekretariat
                </Link>
              </li>
              <li className="text-xs text-red-100 pt-1">
                {settings?.sekretariat_jam || 'Senin – Jumat, 08.00 – 15.00 WIB'}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-red-100">
          <p>
            © {new Date().getFullYear()} {settings?.sekretariat_nama || 'Panitia Seleksi Calon Paskibra Kecamatan Gunung Sindur'}.
          </p>
          <p>Merah Putih · Disiplin · Nasionalisme · Pengabdian</p>
        </div>
      </div>
    </footer>
  );
}
