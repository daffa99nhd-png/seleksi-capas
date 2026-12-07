import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Beranda', to: '/' },
    { label: 'Sejarah', to: '/sejarah' },
    { label: 'Tahapan', to: '/tahapan-seleksi' },
    { label: 'Pengumuman', to: '/pengumuman' },
    { label: 'Kontak', to: '/kontak' },
  ];

  const primaryAction = user
    ? {
        label: user.role === 'admin' ? 'Dashboard Admin' : 'Dashboard Peserta',
        to: user.role === 'admin' ? '/dashboard/admin' : '/dashboard/peserta',
      }
    : { label: 'Daftar / Masuk', to: '/pendaftaran' };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-red-100 shadow-xs no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand lockup (single line) */}
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[#D71920] font-bold text-base sm:text-lg tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D71920]"
        >
          <img
            src="/assets/aistudio/WhatsApp_Image_2026-12-06_at_20.53.03_b4f40c26.jpeg"
            alt="Logo Purna Paskibra Kecamatan Gunung Sindur"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover shrink-0 shadow-xs"
          />
          <span>Paskibra Kecamatan Gunung Sindur</span>
        </Link>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Navigasi Utama">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`text-sm font-semibold whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 ${
                  active
                    ? 'text-[#D71920] border-[#D71920]'
                    : 'text-[#D71920]/80 border-transparent hover:text-[#D71920] hover:border-red-200'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={primaryAction.to}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#D71920] rounded-lg hover:bg-[#A81117] transition-colors duration-150 whitespace-nowrap shrink-0 shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D71920]"
          >
            {primaryAction.label}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#D71920] hover:bg-red-50 transition-colors"
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-red-100 px-4 py-4 space-y-2 shadow-md">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  active ? 'bg-[#FFF5F5] text-[#D71920]' : 'text-[#D71920]/85 hover:bg-red-50'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="pt-2 border-t border-red-100 flex flex-col gap-2">
            <Link
              to={primaryAction.to}
              onClick={() => setMobileOpen(false)}
              className="w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-[#D71920] rounded-lg hover:bg-[#A81117]"
            >
              {primaryAction.label}
            </Link>
            {!user && (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center px-4 py-2.5 text-sm font-semibold text-[#D71920] bg-white border border-red-200 rounded-lg hover:bg-red-50"
              >
                Login Peserta
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
