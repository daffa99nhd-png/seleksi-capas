import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const dbDir = path.resolve(process.cwd(), 'database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'paskibra.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export const GUNUNG_SINDUR_SCHOOLS = [
  'SMKN 1 GUNUNG SINDUR',
  'SMAN 1 GUNUNG SINDUR',
  'SMK BISTEK',
  'SMA NURUL FALAH',
  'PONDOK MODEREN ALGOZALI',
] as const;

export const GUNUNG_SINDUR_VILLAGES = [
  'Cibadung',
  'Cibinong',
  'Cidokom',
  'Curug',
  'Gunung Sindur',
  'Jampang',
  'Pabuaran',
  'Padurenan',
  'Pengasinan',
  'Rawakalong',
] as const;

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS participants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nomor_registrasi TEXT NOT NULL UNIQUE,
      nisn TEXT NOT NULL UNIQUE,
      nik TEXT NOT NULL UNIQUE,
      nama_lengkap TEXT NOT NULL,
      tempat_lahir TEXT NOT NULL,
      tanggal_lahir TEXT NOT NULL,
      jenis_kelamin TEXT NOT NULL,
      agama TEXT NOT NULL,
      alamat_lengkap TEXT NOT NULL,
      desa_kelurahan TEXT NOT NULL,
      no_whatsapp TEXT NOT NULL,
      email TEXT NOT NULL,
      asal_sekolah_kategori TEXT NOT NULL,
      nama_sekolah TEXT NOT NULL,
      kelas TEXT NOT NULL,
      alamat_sekolah TEXT NOT NULL,
      nama_pembimbing TEXT NOT NULL,
      nama_ayah TEXT NOT NULL,
      nama_ibu TEXT NOT NULL,
      no_whatsapp_ortu TEXT NOT NULL,
      alamat_ortu TEXT NOT NULL,
      persetujuan_ortu INTEGER NOT NULL DEFAULT 1,
      persetujuan_kebenaran INTEGER NOT NULL DEFAULT 1,
      tinggi_badan INTEGER NOT NULL,
      berat_badan INTEGER NOT NULL,
      gangguan_penglihatan TEXT NOT NULL,
      menggunakan_kacamata TEXT NOT NULL,
      riwayat_kesehatan TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      status_pendaftaran TEXT NOT NULL DEFAULT 'TERDAFTAR',
      status_verifikasi_berkas TEXT NOT NULL DEFAULT 'MENUNGGU',
      catatan_verifikasi TEXT NOT NULL DEFAULT '',
      berkas_dikunci INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      participant_id INTEGER NOT NULL,
      doc_type TEXT NOT NULL,
      original_name TEXT NOT NULL,
      stored_filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'MENUNGGU',
      catatan TEXT NOT NULL DEFAULT '',
      uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(participant_id, doc_type),
      FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS selection_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      participant_id INTEGER NOT NULL UNIQUE,
      twk_nilai INTEGER,
      twk_status TEXT NOT NULL DEFAULT 'BELUM',
      twk_catatan TEXT NOT NULL DEFAULT '',
      kepribadian_nilai INTEGER,
      kepribadian_status TEXT NOT NULL DEFAULT 'BELUM',
      kepribadian_catatan TEXT NOT NULL DEFAULT '',
      kesehatan_tinggi INTEGER,
      kesehatan_berat INTEGER,
      kesehatan_mata TEXT NOT NULL DEFAULT '',
      kesehatan_tulang_belakang TEXT NOT NULL DEFAULT '',
      kesehatan_telapak_kaki TEXT NOT NULL DEFAULT '',
      kesehatan_mental TEXT NOT NULL DEFAULT '',
      kesehatan_status TEXT NOT NULL DEFAULT 'BELUM',
      kesehatan_catatan_rahasia TEXT NOT NULL DEFAULT '',
      parade_nilai INTEGER,
      parade_status TEXT NOT NULL DEFAULT 'BELUM',
      parade_catatan TEXT NOT NULL DEFAULT '',
      pbb_nilai INTEGER,
      pbb_status TEXT NOT NULL DEFAULT 'BELUM',
      pbb_catatan TEXT NOT NULL DEFAULT '',
      jasmani_pushup INTEGER,
      jasmani_situp INTEGER,
      jasmani_lari TEXT NOT NULL DEFAULT '',
      jasmani_nilai INTEGER,
      jasmani_status TEXT NOT NULL DEFAULT 'BELUM',
      jasmani_catatan TEXT NOT NULL DEFAULT '',
      wawancara_nilai INTEGER,
      wawancara_status TEXT NOT NULL DEFAULT 'BELUM',
      wawancara_catatan TEXT NOT NULL DEFAULT '',
      status_akhir TEXT NOT NULL DEFAULT 'MENUNGGU_HASIL',
      pesan_panitia TEXT NOT NULL DEFAULT '',
      lokasi_ujian TEXT NOT NULL DEFAULT 'Aula Kecamatan Gunung Sindur',
      ruang_ujian TEXT NOT NULL DEFAULT 'Ditentukan Panitia',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS selection_stages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tahap_ke INTEGER NOT NULL UNIQUE,
      judul TEXT NOT NULL,
      subjudul TEXT NOT NULL,
      jadwal_tanggal TEXT NOT NULL,
      lokasi TEXT NOT NULL,
      ketentuan TEXT NOT NULL,
      materi_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      judul TEXT NOT NULL,
      kategori TEXT NOT NULL DEFAULT 'Informasi Resmi',
      ringkasan TEXT NOT NULL,
      isi TEXT NOT NULL,
      tanggal_publish TEXT NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS gallery_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      judul TEXT NOT NULL,
      deskripsi TEXT NOT NULL,
      image_url TEXT NOT NULL,
      tahun TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      participant_id INTEGER NOT NULL,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE
    );
  `);

  const scoreCols = db.prepare('PRAGMA table_info(selection_scores)').all() as Array<{ name: string }>;
  const scoreColNames = new Set(scoreCols.map((c) => c.name));
  const missingScoreCols: Array<[string, string]> = [
    ['parade_nilai', 'INTEGER'],
    ['parade_status', "TEXT NOT NULL DEFAULT 'BELUM'"],
    ['parade_catatan', "TEXT NOT NULL DEFAULT ''"],
    ['pbb_nilai', 'INTEGER'],
    ['pbb_status', "TEXT NOT NULL DEFAULT 'BELUM'"],
    ['pbb_catatan', "TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [col, def] of missingScoreCols) {
    if (!scoreColNames.has(col)) {
      db.exec(`ALTER TABLE selection_scores ADD COLUMN ${col} ${def}`);
    }
  }

  db.prepare(
    "UPDATE participants SET nomor_registrasi = REPLACE(nomor_registrasi, 'PASKIB-GS-', 'PPK-') WHERE nomor_registrasi LIKE 'PASKIB-GS-%'",
  ).run();

  seedDefaults();
}

function seedDefaults(): void {
  const existingStages = db
    .prepare('SELECT tahap_ke, judul FROM selection_stages ORDER BY tahap_ke ASC')
    .all() as Array<{ tahap_ke: number; judul: string }>;
  const isLegacyFiveStages =
    existingStages.length === 5 &&
    existingStages.some((s) => s.tahap_ke === 5 && s.judul === 'Pengumuman Hasil Seleksi');

  if (existingStages.length === 0 || isLegacyFiveStages) {
    if (isLegacyFiveStages) {
      db.prepare('DELETE FROM selection_stages').run();
    }

    const insertStage = db.prepare(`
      INSERT INTO selection_stages (tahap_ke, judul, subjudul, jadwal_tanggal, lokasi, ketentuan, materi_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const defaultStages = [
      [
        1,
        'Seleksi Administrasi (Kelengkapan Berkas & Data)',
        'TAHAP 1',
        'Selama periode pendaftaran daring berlangsung',
        'Portal Pendaftaran Online & Sekretariat Panitia Kec. Gunung Sindur',
        'Peserta wajib melengkapi seluruh data diri, data sekolah, izin orang tua, data kesehatan awal, serta mengunggah seluruh berkas persyaratan wajib hingga berstatus terverifikasi.',
        JSON.stringify([
          'Kelengkapan dan keabsahan biodata peserta (NIK, NISN, alamat, dan kontak aktif)',
          'Data asal sekolah SLTA dan rekomendasi pembina sekolah',
          'Surat Izin Tertulis dari Orang Tua/Wali',
          'Pas foto resmi, foto diri seluruh badan, dan kartu pelajar',
          'Surat Keterangan Sehat resmi dari fasilitas kesehatan',
          'Pencetakan Kartu Ujian PPK setelah pendaftaran berhasil',
        ]),
      ],
      [
        2,
        'Tes Tulis (Wawasan Kebangsaan & Pengetahuan Umum)',
        'TAHAP 2',
        'Akan diumumkan sesuai jadwal resmi panitia',
        'Aula Kecamatan Gunung Sindur (Dapat diatur admin)',
        'Peserta wajib membawa Kartu Ujian PPK yang sudah dicetak, alat tulis, dan mengenakan seragam sekolah rapi.',
        JSON.stringify([
          'Pancasila dan pengamalan nilai-nilainya',
          'Undang-Undang Dasar Negara Republik Indonesia Tahun 1945',
          'Bhinneka Tunggal Ika dalam kehidupan berbangsa',
          'Negara Kesatuan Republik Indonesia (NKRI)',
          'Sejarah perjuangan bangsa Indonesia dan ke-Paskibra-an',
          'Tes kepribadian, sikap nasionalisme, dan integritas peserta',
        ]),
      ],
      [
        3,
        'Seleksi Parade',
        'TAHAP 3',
        'Menyusul setelah Tahap 2',
        'Lapangan / Aula Seleksi Kecamatan Gunung Sindur',
        'Pemeriksaan postur, penampilan, dan kondisi kesehatan awal dilakukan secara objektif oleh tim penilai dan petugas berwenang dengan menjaga kerahasiaan data medis peserta.',
        JSON.stringify([
          'Pengukuran tinggi badan dan berat badan proporsional',
          'Pemeriksaan postur tubuh, bahu, dan struktur tulang belakang',
          'Pemeriksaan anatomi kaki serta kerapihan sikap berdiri',
          'Pemeriksaan penglihatan dan penampilan fisik menyeluruh',
          'Penilaian sikap dasar dan kerapihan peserta',
        ]),
      ],
      [
        4,
        'Seleksi PBB (Peraturan Baris-Berbaris)',
        'TAHAP 4',
        'Menyusul setelah Tahap 3',
        'Lapangan Upacara Kecamatan Gunung Sindur',
        'Peserta wajib mengenakan seragam sesuai instruksi panitia dan hadir 30 menit sebelum sesi penilaian baris-berbaris dimulai.',
        JSON.stringify([
          'Gerakan di tempat (sikap sempurna, istirahat, hormat, hadap kanan/kiri, balik kanan)',
          'Gerakan berjalan (langkah tegap, langkah biasa, jalan di tempat)',
          'Ketegasan aba-aba, kekompakan irama langkah, dan kelurusan barisan',
          'Sikap tampang, fokus konsentrasi, dan ketahanan disiplin di lapangan',
        ]),
      ],
      [
        5,
        'Seleksi Samapta (Kesemaptaan Jasmani)',
        'TAHAP 5',
        'Menyusul setelah Tahap 4',
        'Lapangan Olahraga / Upacara Kecamatan Gunung Sindur',
        'Peserta wajib mengenakan pakaian olahraga sekolah, sepatu lari, dan dinyatakan layak mengikuti tes kebugaran jasmani.',
        JSON.stringify([
          'Lari ketahanan lapangan sesuai standar waktu panitia',
          'Push up sesuai standar durasi dan teknik yang benar',
          'Sit up sesuai standar durasi dan teknik yang benar',
          'Ketahanan fisik, daya tahan napas, dan kelincahan jasmani',
        ]),
      ],
      [
        6,
        'Seleksi Wawancara',
        'TAHAP 6',
        'Menyusul setelah Tahap 5',
        'Sekretariat Panitia Kecamatan Gunung Sindur',
        'Peserta hadir 15 menit sebelum sesi wawancara dimulai dengan membawa Kartu Ujian PPK serta dokumen asli bila diminta verifikasi ulang.',
        JSON.stringify([
          'Motivasi dan ketulusan mengikuti Paskibra Kecamatan Gunung Sindur',
          'Pemahaman peran, wawasan kebangsaan, dan mentalitas Paskibra',
          'Kedisiplinan, tanggung jawab pribadi, dan kerja sama tim',
          'Kemampuan komunikasi lisan yang lugas dan santun',
          'Komitmen mengikuti seluruh rangkaian pemusatan latihan hingga 17 Agustus',
          'Kesiapan dukungan orang tua/wali dan pihak sekolah',
        ]),
      ],
    ];

    const tx = db.transaction(() => {
      for (const s of defaultStages) {
        insertStage.run(...s);
      }
    });
    tx();
  }

  const defaultSettings: Array<[string, string]> = [
    ['periode_pendaftaran', '15 Maret – 30 April 2026'],
    ['status_pendaftaran_portal', 'DIBUKA'],
    ['batas_edit_peserta', '30 April 2026'],
    ['hasil_diumumkan', 'false'],
    [
      'persyaratan_umum',
      [
        'Warga Negara Indonesia, berstatus pelajar kelas X atau XI SMA/SMK/MA sederajat di wilayah Kecamatan Gunung Sindur, Kabupaten Bogor.',
        'Memiliki akhlak terpuji, disiplin, sehat jasmani dan rohani, serta tidak terlibat penyalahgunaan narkotika.',
        'Memiliki Nomor Induk Kependudukan (NIK) dan Nomor Induk Siswa Nasional (NISN) yang valid.',
        'Melampirkan Surat Izin Tertulis dari Orang Tua/Wali serta rekomendasi pembina/sekolah.',
        'Mengunggah Surat Keterangan Sehat resmi beserta pas foto, foto diri, dan kartu pelajar.',
        'Bersedia mengikuti seluruh tahapan seleksi dan pemusatan pendidikan latihan hingga upacara HUT RI.',
      ].join('\n'),
    ],
    [
      'sejarah_indonesia',
      'Gagasan Pasukan Pengibar Bendera Pusaka (Paskibraka) berakar pada peringatan Hari Ulang Tahun Kemerdekaan Republik Indonesia pertama di Yogyakarta pada tahun 1946. Presiden Soekarno menugaskan Mayor (Laut) Husein Mutahar untuk menyiapkan pengibaran bendera pusaka yang melibatkan perwakilan pemuda dari berbagai daerah sebagai simbol persatuan bangsa. Sejak 1967, pembinaan pasukan pengibar bendera semakin terstruktur, hingga pada tahun 1973 istilah Paskibraka diperkenalkan oleh Drs. Idik Sulaeman.\n\nDi tingkat kecamatan di seluruh Indonesia, pembentukan Paskibra kecamatan diselenggarakan sebagai wadah pembinaan generasi muda pelajar tingkat SLTA untuk menanamkan kedisiplinan, kepemimpinan, tanggung jawab, serta kesiapan mengemban tugas mulia mengibarkan Sang Saka Merah Putih pada Upacara Peringatan Detik-Detik Proklamasi Kemerdekaan RI setiap 17 Agustus.',
    ],
    [
      'sejarah_gunung_sindur',
      'Bagian ini disediakan khusus untuk memuat catatan sejarah resmi pembentukan, angkatan perintis, dan perjalanan Paskibra serta Purna Paskibraka Indonesia (PPI) di Kecamatan Gunung Sindur, Kabupaten Bogor.\n\nAdministrator panitia dapat memperbarui dan melengkapi naskah sejarah lokal ini melalui Dashboard Administrator pada menu Pengaturan Website sesuai arsip dan dokumentasi resmi Kecamatan Gunung Sindur agar tidak terdapat kekeliruan fakta historis.',
    ],
    ['sekretariat_nama', 'Panitia Seleksi Calon Paskibra Kecamatan Gunung Sindur'],
    ['sekretariat_wilayah', 'Kecamatan Gunung Sindur, Kabupaten Bogor, Jawa Barat'],
    ['sekretariat_alamat', 'Belum ditetapkan — Silakan perbarui alamat sekretariat resmi melalui Dashboard Administrator.'],
    ['sekretariat_whatsapp', ''],
    ['sekretariat_email', ''],
    ['sekretariat_jam', 'Senin – Jumat, 08.00 – 15.00 WIB'],
    ['sekretariat_maps_url', 'https://www.google.com/maps?q=Kecamatan+Gunung+Sindur,+Kabupaten+Bogor,+Jawa+Barat&output=embed'],
    ['sekretariat_maps_link', 'https://maps.google.com/?q=Kecamatan+Gunung+Sindur,+Kabupaten+Bogor,+Jawa+Barat'],
  ];

  const insertSetting = db.prepare('INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)');
  const txSettings = db.transaction(() => {
    for (const [key, val] of defaultSettings) {
      insertSetting.run(key, val);
    }
  });
  txSettings();

  const announcementCount = (db.prepare('SELECT COUNT(*) as count FROM announcements').get() as { count: number }).count;
  if (announcementCount === 0) {
    const insertAnn = db.prepare(`
      INSERT INTO announcements (judul, kategori, ringkasan, isi, tanggal_publish, is_published)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    insertAnn.run(
      'Pembukaan Pendaftaran Seleksi Calon Paskibra Kecamatan Gunung Sindur',
      'Pengumuman Resmi',
      'Pendaftaran daring bagi pelajar SMA/SMK/MA se-Kecamatan Gunung Sindur telah dibuka melalui portal resmi.',
      'Panitia Seleksi Calon Paskibra Kecamatan Gunung Sindur mengundang putra-putri terbaik dari sekolah tingkat SLTA di wilayah Kecamatan Gunung Sindur untuk mengikuti seleksi calon anggota Paskibra.\n\nPastikan seluruh data diri (termasuk NIK dan NISN), data sekolah, izin orang tua, data kesehatan awal, serta 5 dokumen persyaratan termasuk Surat Keterangan Sehat telah dipersiapkan sebelum mengisi formulir pendaftaran.',
      new Date().toISOString().slice(0, 10),
    );
    insertAnn.run(
      'Ketentuan Cetak Kartu Ujian PPK Bagi Peserta Terdaftar',
      'Panduan Peserta',
      'Peserta yang telah mendaftar dapat login ke Dashboard Peserta untuk mencetak Kartu Ujian PPK.',
      'Setelah menyelesaikan pendaftaran dan memperoleh Nomor Registrasi unik, peserta diwajibkan login ke Dashboard Peserta untuk memantau status verifikasi administrasi serta mencetak Kartu Ujian PPK.\n\nKartu Ujian PPK wajib dibawa dalam bentuk cetak fisik pada seluruh tahapan seleksi tatap muka (Tes Tulis, Parade, PBB, Samapta, dan Wawancara) beserta kartu pelajar asli.',
      new Date().toISOString().slice(0, 10),
    );
  }

  const galleryCount = (db.prepare('SELECT COUNT(*) as count FROM gallery_items').get() as { count: number }).count;
  if (galleryCount === 0) {
    const insertGallery = db.prepare(`
      INSERT INTO gallery_items (judul, deskripsi, image_url, tahun)
      VALUES (?, ?, ?, ?)
    `);
    insertGallery.run(
      'Pengibaran Sang Saka Merah Putih',
      'Pasukan pengibar bendera melaksanakan tugas pengibaran dengan formasi disiplin dan khidmat pada upacara peringatan kemerdekaan.',
      '/src/assets/images/hero_paskibra_ceremony_1796560972238.jpg',
      '2025',
    );
    insertGallery.run(
      'Upacara Peringatan HUT Kemerdekaan RI',
      'Barisan Paskibra dalam upacara resmi tingkat wilayah dengan seragam putih kebanggaan dan atribut Merah Putih.',
      '/src/assets/images/sejarah_upacara_hut_1796560971924.jpg',
      '2025',
    );
    insertGallery.run(
      'Latihan Peraturan Baris-Berbaris (PBB)',
      'Pembinaan ketegasan sikap, kekompakan langkah, dan kedisiplinan calon anggota selama masa pelatihan.',
      '/src/assets/images/galeri_pelatihan_pbb_1796560973016.jpg',
      '2025',
    );
    insertGallery.run(
      'Prosesi Pengukuhan Anggota Paskibra',
      'Momen pengukuhan resmi dengan penyematan kendit Merah Putih sebelum pelaksanaan tugas upacara.',
      '/src/assets/images/galeri_pengukuhan_ppi_1796560973723.jpg',
      '2025',
    );
  }

  const officialPhotos: Array<[string, string, string, string]> = [
    [
      'Kebersamaan Paskibra Kecamatan Gunung Sindur',
      'Momen kebersamaan dan kekompakan anggota Paskibra serta pembina Kecamatan Gunung Sindur di lapangan upacara.',
      '/assets/aistudio/WhatsApp_Image_2026-12-06_at_19.23.03_3c17b4e9.jpeg',
      '2025',
    ],
    [
      'Pasukan Paskibra & Pembina Kecamatan Gunung Sindur',
      'Formasi resmi pasukan pengibar bendera dan tim pembina di lapangan upacara HUT Kemerdekaan RI Kecamatan Gunung Sindur.',
      '/assets/aistudio/WhatsApp_Image_2026-12-06_at_19.23.06_d29ee6c2.jpeg',
      '2025',
    ],
  ];

  const hasPhotoStmt = db.prepare('SELECT 1 FROM gallery_items WHERE image_url = ?');
  const insertGalleryItem = db.prepare(`
    INSERT INTO gallery_items (judul, deskripsi, image_url, tahun)
    VALUES (?, ?, ?, ?)
  `);

  for (const photo of officialPhotos) {
    if (!hasPhotoStmt.get(photo[2])) {
      insertGalleryItem.run(...photo);
    }
  }
}

export function getSettingsMap(): Record<string, string> {
  const rows = db.prepare('SELECT key, value FROM site_settings').all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}
