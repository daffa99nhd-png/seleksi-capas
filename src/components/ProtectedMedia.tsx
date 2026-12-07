import React, { useEffect, useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { getMemoryToken, getProtectedDocUrl } from '../lib/api';

interface ProtectedMediaProps {
  docId: number;
  mimeType: string;
  alt: string;
  className?: string;
  isCardPhoto?: boolean;
}

export function ProtectedMedia({
  docId,
  mimeType,
  alt,
  className = '',
  isCardPhoto = false,
}: ProtectedMediaProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    async function loadFile() {
      setLoading(true);
      setError(false);
      try {
        const headers: Record<string, string> = {
          'X-Requested-With': 'XMLHttpRequest',
        };
        const token = getMemoryToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const res = await fetch(getProtectedDocUrl(docId), {
          headers,
          credentials: 'include',
        });

        if (!res.ok) throw new Error('Gagal memuat berkas');
        const blob = await res.blob();
        createdUrl = URL.createObjectURL(blob);
        if (active) {
          setObjectUrl(createdUrl);
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadFile();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [docId]);

  if (loading) {
    return (
      <div className={`flex items-center justify-center bg-[#FFF5F5] text-[#D71920] ${className}`}>
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  if (error || !objectUrl) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#FFF5F5] border border-red-200 text-[#D71920] p-3 text-center ${className}`}
      >
        <FileText className="w-6 h-6 mb-1" />
        <span className="text-[11px] font-semibold">
          {isCardPhoto ? 'Pas Foto' : 'Berkas tidak tersedia'}
        </span>
      </div>
    );
  }

  if (mimeType === 'application/pdf') {
    return (
      <div className="space-y-2 w-full">
        <iframe src={objectUrl} title={alt} className={`w-full rounded-lg border border-red-100 ${className}`} />
        <a
          href={objectUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D71920] hover:underline"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Buka Dokumen PDF di Tab Baru</span>
        </a>
      </div>
    );
  }

  return (
    <img
      src={objectUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
    />
  );
}
