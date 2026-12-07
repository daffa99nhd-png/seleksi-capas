export function cleanString(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function isValidNISN(nisn: string): boolean {
  return /^\d{10}$/.test(nisn);
}

export function isValidNIK(nik: string): boolean {
  return /^\d{16}$/.test(nik);
}

export function isValidIndonesianPhone(phone: string): boolean {
  const normalized = phone.replace(/[\s\-()]/g, '');
  return /^(\+62|62|0)8[1-9][0-9]{6,11}$/.test(normalized);
}

export function normalizePhone(phone: string): string {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+62')) return '0' + cleaned.slice(3);
  if (cleaned.startsWith('62')) return '0' + cleaned.slice(2);
  return cleaned;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function isValidDateISO(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const d = new Date(dateStr);
  return !Number.isNaN(d.getTime());
}

export function isSafeHttpUrl(urlStr: string): boolean {
  if (!urlStr) return true;
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const ALLOWED_DOC_TYPES = [
  'foto_diri',
  'pas_foto',
  'kartu_pelajar',
  'surat_izin_ortu',
  'surat_keterangan_sehat',
] as const;

export type DocType = (typeof ALLOWED_DOC_TYPES)[number];

export const DOC_LABELS: Record<DocType, string> = {
  foto_diri: 'Foto Diri (Seluruh Badan)',
  pas_foto: 'Pas Foto Resmi',
  kartu_pelajar: 'Kartu Pelajar',
  surat_izin_ortu: 'Surat Izin Orang Tua / Wali',
  surat_keterangan_sehat: 'Surat Keterangan Sehat',
};
