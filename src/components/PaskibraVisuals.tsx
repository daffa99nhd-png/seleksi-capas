import React from 'react';

export function PaskibraEmblem({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#FFFFFF" stroke="#D71920" strokeWidth="3" />
      <path d="M32 6L46 14V31C46 42.5 39.5 51.2 32 56C24.5 51.2 18 42.5 18 31V14L32 6Z" fill="#D71920" />
      <path d="M32 10.5L42 16.5V30.8C42 39.8 37.3 46.8 32 50.8C26.7 46.8 22 39.8 22 30.8V16.5L32 10.5Z" fill="#FFFFFF" />
      <rect x="24" y="18" width="16" height="6" rx="1" fill="#D71920" />
      <rect x="24" y="24" width="16" height="6" rx="1" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="0.6" />
      <path d="M32 33L34.2 37.5L39.2 38.2L35.6 41.7L36.5 46.6L32 44.3L27.5 46.6L28.4 41.7L24.8 38.2L29.8 37.5L32 33Z" fill="#D71920" />
    </svg>
  );
}

export function WavingIndonesianFlag({ className = 'w-44 h-28' }: { className?: string }) {
  return (
    <div className={`relative inline-flex items-end gap-1.5 select-none ${className}`}>
      {/* Tiang Bendera Putih Perak */}
      <div className="w-1.5 h-full rounded-full bg-gradient-to-b from-white via-red-100 to-white/80 shadow-sm shrink-0 relative">
        <div className="w-3 h-3 rounded-full bg-white border-2 border-[#D71920] -translate-x-[3px] -translate-y-1 shadow-sm" />
      </div>

      {/* Bendera Merah Putih Berkibar */}
      <div className="relative w-full h-[78%] self-start mt-1.5 rounded-r-md overflow-hidden shadow-lg border border-white/40 animate-flag-wave">
        <div className="h-1/2 w-full bg-[#D71920]" />
        <div className="h-1/2 w-full bg-[#FFFFFF]" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-flag-sheen pointer-events-none" />
      </div>
    </div>
  );
}

export function WaveRedToWhite({ className = '' }: { className?: string }) {
  return (
    <div className={`w-full overflow-hidden leading-none bg-[#A81117] ${className}`} aria-hidden="true">
      <svg viewBox="0 0 1440 84" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-12 sm:h-16 md:h-20 block" preserveAspectRatio="none">
        <path
          d="M0 36C240 82 480 82 720 42C960 2 1200 2 1440 42V84H0V36Z"
          fill="#FFFFFF"
          fillOpacity="0.22"
        />
        <path
          d="M0 54C260 12 520 12 780 48C1040 84 1260 76 1440 34V84H0V54Z"
          fill="#FFFFFF"
        />
      </svg>
    </div>
  );
}

export function WaveWhiteToSoftRed({ className = '' }: { className?: string }) {
  return (
    <div className={`w-full overflow-hidden leading-none bg-white ${className}`} aria-hidden="true">
      <svg viewBox="0 0 1440 72" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-10 sm:h-14 block" preserveAspectRatio="none">
        <path
          d="M0 24C320 68 640 68 960 28C1180 2 1320 6 1440 22V72H0V24Z"
          fill="#D71920"
          fillOpacity="0.08"
        />
        <path
          d="M0 44C360 8 720 8 1080 44C1260 62 1360 56 1440 40V72H0V44Z"
          fill="#FFF5F5"
        />
      </svg>
    </div>
  );
}

export function WaveSoftRedToRed({ className = '' }: { className?: string }) {
  return (
    <div className={`w-full overflow-hidden leading-none bg-[#FFF5F5] ${className}`} aria-hidden="true">
      <svg viewBox="0 0 1440 72" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-10 sm:h-14 block" preserveAspectRatio="none">
        <path
          d="M0 32C360 72 720 72 1080 30C1260 10 1360 14 1440 28V72H0V32Z"
          fill="#D71920"
        />
      </svg>
    </div>
  );
}
