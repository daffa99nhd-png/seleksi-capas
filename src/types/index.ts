export interface SiteSettings {
  periode_pendaftaran: string;
  status_pendaftaran_portal: 'DIBUKA' | 'BELUM_DIBUKA' | 'DITUTUP';
  batas_edit_peserta: string;
  hasil_diumumkan: string;
  persyaratan_umum: string;
  sejarah_indonesia: string;
  sejarah_gunung_sindur: string;
  sekretariat_nama: string;
  sekretariat_wilayah: string;
  sekretariat_alamat: string;
  sekretariat_whatsapp: string;
  sekretariat_email: string;
  sekretariat_jam: string;
  sekretariat_maps_url: string;
  sekretariat_maps_link: string;
}

export interface SelectionStage {
  id: number;
  tahap_ke: number;
  judul: string;
  subjudul: string;
  jadwal_tanggal: string;
  lokasi: string;
  ketentuan: string;
  materi: string[];
}

export interface Announcement {
  id: number;
  judul: string;
  kategori: string;
  ringkasan: string;
  isi: string;
  tanggal_publish: string;
  is_published: number;
  created_at: string;
}

export interface GalleryItem {
  id: number;
  judul: string;
  deskripsi: string;
  image_url: string;
  tahun: string;
}

export interface DocumentItem {
  id: number;
  participant_id?: number;
  doc_type: 'foto_diri' | 'pas_foto' | 'kartu_pelajar' | 'surat_izin_ortu' | 'surat_keterangan_sehat';
  original_name: string;
  mime_type: string;
  file_size: number;
  status: 'MENUNGGU' | 'TERVERIFIKASI' | 'PERLU_PERBAIKAN';
  catatan: string;
  uploaded_at: string;
}

export interface SelectionScore {
  id: number;
  participant_id: number;
  twk_nilai: number | null;
  twk_status: 'BELUM' | 'LOLOS' | 'TIDAK_LOLOS';
  twk_catatan: string;
  kepribadian_nilai: number | null;
  kepribadian_status: 'BELUM' | 'LOLOS' | 'TIDAK_LOLOS';
  kepribadian_catatan: string;
  kesehatan_tinggi: number | null;
  kesehatan_berat: number | null;
  kesehatan_mata: string;
  kesehatan_tulang_belakang: string;
  kesehatan_telapak_kaki: string;
  kesehatan_mental: string;
  kesehatan_status: 'BELUM' | 'LOLOS' | 'TIDAK_LOLOS';
  kesehatan_catatan_rahasia: string;
  parade_nilai: number | null;
  parade_status: 'BELUM' | 'LOLOS' | 'TIDAK_LOLOS';
  parade_catatan: string;
  pbb_nilai: number | null;
  pbb_status: 'BELUM' | 'LOLOS' | 'TIDAK_LOLOS';
  pbb_catatan: string;
  jasmani_pushup: number | null;
  jasmani_situp: number | null;
  jasmani_lari: string;
  jasmani_nilai: number | null;
  jasmani_status: 'BELUM' | 'LOLOS' | 'TIDAK_LOLOS';
  jasmani_catatan: string;
  wawancara_nilai: number | null;
  wawancara_status: 'BELUM' | 'LOLOS' | 'TIDAK_LOLOS';
  wawancara_catatan: string;
  status_akhir: 'MENUNGGU_HASIL' | 'LOLOS' | 'TIDAK_LOLOS';
  pesan_panitia: string;
  lokasi_ujian: string;
  ruang_ujian: string;
}

export interface ParticipantProfile {
  id: number;
  nomor_registrasi: string;
  nisn: string;
  nik: string;
  nama_lengkap: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: string;
  agama: string;
  alamat_lengkap: string;
  desa_kelurahan: string;
  no_whatsapp: string;
  email: string;
  asal_sekolah_kategori: string;
  nama_sekolah: string;
  kelas: string;
  alamat_sekolah: string;
  nama_pembimbing: string;
  nama_ayah: string;
  nama_ibu: string;
  no_whatsapp_ortu: string;
  alamat_ortu: string;
  tinggi_badan: number;
  berat_badan: number;
  gangguan_penglihatan: string;
  menggunakan_kacamata: string;
  riwayat_kesehatan: string;
  status_pendaftaran: string;
  status_verifikasi_berkas: 'MENUNGGU' | 'TERVERIFIKASI' | 'DITOLAK';
  catatan_verifikasi: string;
  berkas_dikunci: number;
  created_at: string;
  updated_at: string;
}

export interface PublicBootstrap {
  settings: SiteSettings;
  stages: SelectionStage[];
  announcements: Announcement[];
  gallery: GalleryItem[];
  schools: string[];
  villages: string[];
  counts: {
    totalPendaftar: number;
    terverifikasi: number;
    totalLolos: number;
  };
}

export interface AuthUser {
  id: number;
  role: 'participant' | 'admin';
  nama_lengkap?: string;
  nama?: string;
  nomor_registrasi?: string;
  email: string;
}
