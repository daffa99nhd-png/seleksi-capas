# Sistem Informasi Pendaftaran Calon Paskibra Kecamatan Gunung Sindur

Portal resmi pendaftaran dan seleksi calon Pasukan Pengibar Bendera Pusaka (Paskibra) tingkat Kecamatan Gunung Sindur, Kabupaten Bogor, Jawa Barat.

## Fitur Utama

- **Portal Publik Merah Putih Nasionalis**: Beranda, Sejarah Paskibra Kecamatan Gunung Sindur, Tahapan Seleksi 5 Fase, Pengumuman Hasil Seleksi (tanpa mengekspos data medis pribadi), dan Kontak Sekretariat Panitia.
- **Pendaftaran Lengkap & Terstruktur**:
  - Data Diri (termasuk NIK 16 digit & NISN 10 digit wajib),
  - Pilihan Sekolah Wilayah Kecamatan Gunung Sindur (`SMKN 1 GUNUNG SINDUR`, `SMAN 1 GUNUNG SINDUR`, `SMK BISTEK`, `SMA NURUL FALAH`, `PONDOK MODEREN ALGOJALI`, dan sekolah lainnya),
  - Data Orang Tua & persetujuan wali,
  - Data Kesehatan Awal (privat),
  - Unggah 5 Dokumen Wajib (Foto Diri, Pas Foto, Kartu Pelajar, Surat Izin Orang Tua, Surat Keterangan Sehat) dengan pratinjau sebelum kirim.
- **Dashboard Peserta & Cetak Kartu Ujian PPK**:
  - Login dengan Nomor Registrasi atau NISN + pemulihan sandi aman,
  - Kartu Ujian Peserta (Kartu Ujian PPK) siap cetak (`Print / Simpan PDF`),
  - Pemantauan verifikasi berkas, jadwal, nilai/status 5 tahapan seleksi, dan pengeditan data sebelum tenggat.
- **Dashboard Administrator / Panitia**:
  - Aktivasi administrator perdana (first-run setup) atau login menggunakan `ADMIN_PASSCODE`,
  - Manajemen peserta, pratinjau berkas terproteksi, verifikasi dokumen, input nilai 5 tahap seleksi,
  - Statistik pendaftar & grafik sebaran asal sekolah,
  - CMS Sejarah Gunung Sindur, Galeri Dokumentasi, Pengumuman, Status Pendaftaran, dan Kontak Sekretariat.

## Cara Instalasi & Menjalankan di Visual Studio Code

1. **Prasyarat**: Pastikan Node.js versi 20 atau lebih baru sudah terpasang.
2. **Instalasi Dependensi**:
   ```bash
   npm install
   ```
3. **Konfigurasi Variabel Lingkungan (Opsional untuk Pengembangan Lokal)**:
   Salin `.env.example` menjadi `.env` dan sesuaikan nilai berikut:
   ```env
   ADMIN_PASSCODE=kode_rahasia_panitia
   ADMIN_EMAIL=panitia@paskibragunungsindur.id
   SESSION_SECRET=kunci_acak_minimal_32_karakter
   ```
   > Jika `ADMIN_PASSCODE` dikosongkan, Anda dapat langsung membuat akun administrator pertama kali melalui halaman `/admin/login`.
4. **Inisialisasi Database SQLite**:
   Database lokal (`database/paskibra.db`) beserta seluruh tabel dan data awal tahapan seleksi otomatis dibuat saat server pertama kali dijalankan.
5. **Jalankan Mode Pengembangan (Port 3000)**:
   ```bash
   npm run dev
   ```
   Buka browser pada `http://localhost:3000`.

## Build & Deploy ke Hosting (Node.js / VPS / Cloud Run)

1. Bangun berkas frontend produksi:
   ```bash
   npm run build
   ```
2. Jalankan server produksi Express (`NODE_ENV=production`):
   ```bash
   NODE_ENV=production npm start
   ```
3. Pastikan direktori `database/` dan `uploads/` memiliki izin tulis persisten di server hosting agar data SQLite dan berkas dokumen peserta tetap aman tersimpan.
