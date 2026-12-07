import crypto from 'crypto';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import {
  db,
  getSettingsMap,
  GUNUNG_SINDUR_SCHOOLS,
  GUNUNG_SINDUR_VILLAGES,
  uploadsDir,
} from '../database/db.ts';
import {
  clearSessionCookie,
  extractToken,
  hashPassword,
  requireAuth,
  setSessionCookie,
  signSessionToken,
  timingSafeEqualString,
  verifyCsrfIfCookieAuth,
  verifyPassword,
  verifySessionToken,
  type AuthenticatedRequest,
} from './auth.ts';
import {
  ALLOWED_DOC_TYPES,
  cleanString,
  isSafeHttpUrl,
  isValidDateISO,
  isValidEmail,
  isValidIndonesianPhone,
  isValidNIK,
  isValidNISN,
  normalizePhone,
  type DocType,
} from './validation.ts';

const privateDocsDir = path.join(uploadsDir, 'docs');
const publicGalleryDir = path.join(uploadsDir, 'gallery');
if (!fs.existsSync(privateDocsDir)) fs.mkdirSync(privateDocsDir, { recursive: true });
if (!fs.existsSync(publicGalleryDir)) fs.mkdirSync(publicGalleryDir, { recursive: true });

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf']);
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

const docStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, privateDocsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXT.has(ext) ? ext : '.bin';
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

const uploadDocs = multer({
  storage: docStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXT.has(ext) || !ALLOWED_MIME.has(file.mimetype)) {
      cb(new Error('Format berkas harus JPG, PNG, WEBP, atau PDF (maksimal 5 MB).'));
      return;
    }
    cb(null, true);
  },
});

const galleryStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, publicGalleryDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

const uploadGallery = multer({
  storage: galleryStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext) || !['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      cb(new Error('Foto galeri harus berformat JPG, PNG, atau WEBP (maksimal 5 MB).'));
      return;
    }
    cb(null, true);
  },
});

function removeFilesSafely(files: Express.Multer.File[] | undefined): void {
  if (!files) return;
  for (const f of files) {
    try {
      const resolved = path.resolve(f.path);
      if (resolved.startsWith(uploadsDir + path.sep) && fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
    } catch {
      // ignore cleanup error
    }
  }
}

function generateRegistrationNumber(): string {
  const year = new Date().getFullYear();
  const prefix = `PPK-${year}-`;
  const rows = db
    .prepare('SELECT nomor_registrasi FROM participants WHERE nomor_registrasi LIKE ?')
    .all(`${prefix}%`) as Array<{ nomor_registrasi: string }>;

  let maxSeq = 0;
  for (const r of rows) {
    const tail = r.nomor_registrasi.slice(prefix.length);
    const num = Number.parseInt(tail, 10);
    if (Number.isFinite(num) && num > maxSeq) {
      maxSeq = num;
    }
  }
  const seq = maxSeq + 1;
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

export function createApiRouter(): express.Router {
  const router = express.Router();

  // ---------------- PUBLIC ROUTES ----------------
  router.get('/public/bootstrap', (_req: Request, res: Response) => {
    const settings = getSettingsMap();
    const stages = db.prepare('SELECT * FROM selection_stages ORDER BY tahap_ke ASC').all() as Array<
      Record<string, unknown>
    >;
    const announcements = db
      .prepare('SELECT * FROM announcements WHERE is_published = 1 ORDER BY tanggal_publish DESC, id DESC')
      .all();
    const gallery = db.prepare('SELECT * FROM gallery_items ORDER BY id DESC').all();
    const counts = db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM participants) as totalPendaftar,
          (SELECT COUNT(*) FROM participants WHERE status_verifikasi_berkas = 'TERVERIFIKASI') as terverifikasi,
          (SELECT COUNT(*) FROM selection_scores WHERE status_akhir = 'LOLOS') as totalLolos`,
      )
      .get();

    res.json({
      settings,
      stages: stages.map((s) => ({
        ...s,
        materi: JSON.parse(String(s.materi_json || '[]')),
      })),
      announcements,
      gallery,
      schools: GUNUNG_SINDUR_SCHOOLS,
      villages: GUNUNG_SINDUR_VILLAGES,
      counts,
    });
  });

  router.get('/public/gallery-image/:filename', (req: Request, res: Response) => {
    const filename = path.basename(String(req.params.filename || ''));
    const resolved = path.resolve(publicGalleryDir, filename);
    if (!resolved.startsWith(publicGalleryDir + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Gambar tidak ditemukan.' });
      return;
    }
    res.sendFile(resolved);
  });

  router.get('/public/results', (req: Request, res: Response) => {
    const settings = getSettingsMap();
    const q = cleanString(req.query.q, 120).toLowerCase();
    const hasilDiumumkan = settings.hasil_diumumkan === 'true';

    if (!hasilDiumumkan) {
      res.json({
        published: false,
        results: [],
        message: 'Pengumuman hasil akhir seleksi belum diterbitkan oleh Panitia Seleksi.',
      });
      return;
    }

    const rows = db
      .prepare(
        `SELECT
          p.nama_lengkap,
          p.nomor_registrasi,
          p.nama_sekolah,
          s.status_akhir,
          s.pesan_panitia
        FROM participants p
        JOIN selection_scores s ON s.participant_id = p.id
        ORDER BY p.nama_lengkap ASC`,
      )
      .all() as Array<{
      nama_lengkap: string;
      nomor_registrasi: string;
      nama_sekolah: string;
      status_akhir: string;
      pesan_panitia: string;
    }>;

    const filtered = q
      ? rows.filter(
          (r) =>
            r.nama_lengkap.toLowerCase().includes(q) ||
            r.nomor_registrasi.toLowerCase().includes(q) ||
            r.nama_sekolah.toLowerCase().includes(q),
        )
      : rows;

    res.json({
      published: true,
      results: filtered,
    });
  });

  // ---------------- PARTICIPANT REGISTRATION ----------------
  router.post(
    '/participants/register',
    (req: Request, res: Response, next) => {
      uploadDocs.fields([
        { name: 'foto_diri', maxCount: 1 },
        { name: 'pas_foto', maxCount: 1 },
        { name: 'kartu_pelajar', maxCount: 1 },
        { name: 'surat_izin_ortu', maxCount: 1 },
        { name: 'surat_keterangan_sehat', maxCount: 1 },
      ])(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err.message || 'Gagal mengunggah berkas.' });
          return;
        }
        next();
      });
    },
    (req: Request, res: Response) => {
      const filesMap = (req.files || {}) as Record<string, Express.Multer.File[]>;
      const allUploadedFiles = Object.values(filesMap).flat();

      try {
        const settings = getSettingsMap();
        if (settings.status_pendaftaran_portal !== 'DIBUKA') {
          removeFilesSafely(allUploadedFiles);
          res.status(403).json({
            error:
              settings.status_pendaftaran_portal === 'BELUM_DIBUKA'
                ? 'Pendaftaran calon Paskibra belum dibuka.'
                : 'Periode pendaftaran calon Paskibra sudah ditutup.',
          });
          return;
        }

        const body = req.body as Record<string, unknown>;
        const nama_lengkap = cleanString(body.nama_lengkap, 120);
        const nisn = cleanString(body.nisn, 20);
        const nik = cleanString(body.nik, 20);
        const tempat_lahir = cleanString(body.tempat_lahir, 80);
        const tanggal_lahir = cleanString(body.tanggal_lahir, 20);
        const jenis_kelamin = cleanString(body.jenis_kelamin, 20);
        const agama = cleanString(body.agama, 40);
        const alamat_lengkap = cleanString(body.alamat_lengkap, 300);
        const desa_kelurahan = cleanString(body.desa_kelurahan, 80);
        const no_whatsapp = cleanString(body.no_whatsapp, 25);
        const email = cleanString(body.email, 120).toLowerCase();

        const asal_sekolah_kategori = cleanString(body.asal_sekolah_kategori, 120);
        const nama_sekolah = cleanString(body.nama_sekolah, 160);
        const kelas = cleanString(body.kelas, 20);
        const alamat_sekolah = cleanString(body.alamat_sekolah, 250);
        const nama_pembimbing = cleanString(body.nama_pembimbing, 120);

        const nama_ayah = cleanString(body.nama_ayah, 120);
        const nama_ibu = cleanString(body.nama_ibu, 120);
        const no_whatsapp_ortu = cleanString(body.no_whatsapp_ortu, 25);
        const alamat_ortu = cleanString(body.alamat_ortu, 300);

        const tinggi_badan = Number(body.tinggi_badan);
        const berat_badan = Number(body.berat_badan);
        const gangguan_penglihatan = cleanString(body.gangguan_penglihatan, 10);
        const menggunakan_kacamata = cleanString(body.menggunakan_kacamata, 10);
        const riwayat_kesehatan = cleanString(body.riwayat_kesehatan, 500);

        const password = typeof body.password === 'string' ? body.password : '';
        const persetujuan_ortu = body.persetujuan_ortu === 'true' || body.persetujuan_ortu === true;
        const persetujuan_kebenaran =
          body.persetujuan_kebenaran === 'true' || body.persetujuan_kebenaran === true;

        // Strict validations
        if (!nama_lengkap || nama_lengkap.length < 3) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'Nama lengkap wajib diisi minimal 3 karakter.' });
          return;
        }
        if (!isValidNISN(nisn)) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'NISN wajib terdiri dari tepat 10 digit angka.' });
          return;
        }
        if (!isValidNIK(nik)) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'NIK wajib diisi dan harus terdiri dari tepat 16 digit angka.' });
          return;
        }
        if (!tempat_lahir || !isValidDateISO(tanggal_lahir)) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'Tempat dan tanggal lahir wajib diisi dengan benar.' });
          return;
        }
        if (!['Laki-laki', 'Perempuan'].includes(jenis_kelamin)) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'Jenis kelamin wajib dipilih.' });
          return;
        }
        if (!agama || !alamat_lengkap || !desa_kelurahan) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'Agama, alamat lengkap, dan desa/kelurahan wajib diisi.' });
          return;
        }
        if (!isValidIndonesianPhone(no_whatsapp)) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'Nomor WhatsApp aktif harus format nomor seluler Indonesia (08xx / 628xx).' });
          return;
        }
        if (!isValidEmail(email)) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'Format alamat email aktif tidak valid.' });
          return;
        }
        if (!asal_sekolah_kategori || !nama_sekolah || !kelas || !alamat_sekolah || !nama_pembimbing) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'Seluruh data sekolah dan nama guru pembimbing wajib diisi.' });
          return;
        }
        if (!nama_ayah || !nama_ibu || !alamat_ortu || !isValidIndonesianPhone(no_whatsapp_ortu)) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'Data orang tua dan nomor WhatsApp orang tua aktif wajib valid.' });
          return;
        }
        if (!Number.isFinite(tinggi_badan) || tinggi_badan < 130 || tinggi_badan > 220) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'Tinggi badan harus diisi antara 130 - 220 cm.' });
          return;
        }
        if (!Number.isFinite(berat_badan) || berat_badan < 30 || berat_badan > 150) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'Berat badan harus diisi antara 30 - 150 kg.' });
          return;
        }
        if (!['Ya', 'Tidak'].includes(gangguan_penglihatan) || !['Ya', 'Tidak'].includes(menggunakan_kacamata)) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'Informasi kondisi penglihatan dan kacamata wajib dipilih.' });
          return;
        }
        if (password.length < 6) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({ error: 'Password akun peserta minimal 6 karakter.' });
          return;
        }
        if (!persetujuan_ortu || !persetujuan_kebenaran) {
          removeFilesSafely(allUploadedFiles);
          res.status(400).json({
            error: 'Anda wajib menyetujui pernyataan kebenaran data dan izin orang tua/wali.',
          });
          return;
        }

        // Check all 5 mandatory documents including surat_keterangan_sehat
        for (const docType of ALLOWED_DOC_TYPES) {
          if (!filesMap[docType] || filesMap[docType].length === 0) {
            removeFilesSafely(allUploadedFiles);
            res.status(400).json({ error: `Dokumen wajib (${docType.replaceAll('_', ' ')}) belum diunggah.` });
            return;
          }
        }

        // Check uniqueness of NISN & NIK
        const existing = db
          .prepare('SELECT id, nisn, nik FROM participants WHERE nisn = ? OR nik = ?')
          .get(nisn, nik) as { id: number; nisn: string; nik: string } | undefined;
        if (existing) {
          removeFilesSafely(allUploadedFiles);
          if (existing.nisn === nisn) {
            res.status(409).json({ error: 'NISN ini sudah terdaftar. Silakan login menggunakan NISN Anda.' });
            return;
          }
          res.status(409).json({ error: 'NIK ini sudah terdaftar pada sistem seleksi.' });
          return;
        }

        const password_hash = hashPassword(password);
        const normWa = normalizePhone(no_whatsapp);
        const normWaOrtu = normalizePhone(no_whatsapp_ortu);

        let createdId = 0;
        let nomorRegistrasi = '';

        const tx = db.transaction(() => {
          nomorRegistrasi = generateRegistrationNumber();
          const info = db
            .prepare(
              `INSERT INTO participants (
                nomor_registrasi, nisn, nik, nama_lengkap, tempat_lahir, tanggal_lahir,
                jenis_kelamin, agama, alamat_lengkap, desa_kelurahan, no_whatsapp, email,
                asal_sekolah_kategori, nama_sekolah, kelas, alamat_sekolah, nama_pembimbing,
                nama_ayah, nama_ibu, no_whatsapp_ortu, alamat_ortu,
                persetujuan_ortu, persetujuan_kebenaran,
                tinggi_badan, berat_badan, gangguan_penglihatan, menggunakan_kacamata, riwayat_kesehatan,
                password_hash
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            )
            .run(
              nomorRegistrasi,
              nisn,
              nik,
              nama_lengkap,
              tempat_lahir,
              tanggal_lahir,
              jenis_kelamin,
              agama,
              alamat_lengkap,
              desa_kelurahan,
              normWa,
              email,
              asal_sekolah_kategori,
              nama_sekolah,
              kelas,
              alamat_sekolah,
              nama_pembimbing,
              nama_ayah,
              nama_ibu,
              normWaOrtu,
              alamat_ortu,
              1,
              1,
              tinggi_badan,
              berat_badan,
              gangguan_penglihatan,
              menggunakan_kacamata,
              riwayat_kesehatan,
              password_hash,
            );

          createdId = Number(info.lastInsertRowid);

          const insertDoc = db.prepare(
            `INSERT INTO documents (participant_id, doc_type, original_name, stored_filename, mime_type, file_size)
             VALUES (?, ?, ?, ?, ?, ?)`,
          );

          for (const docType of ALLOWED_DOC_TYPES) {
            const file = filesMap[docType][0];
            insertDoc.run(createdId, docType, file.originalname, file.filename, file.mimetype, file.size);
          }

          db.prepare('INSERT INTO selection_scores (participant_id) VALUES (?)').run(createdId);
        });

        tx();

        const token = signSessionToken({ role: 'participant', id: createdId, email });
        setSessionCookie(res, token);

        res.status(201).json({
          message: 'Pendaftaran berhasil dikirim.',
          nomor_registrasi: nomorRegistrasi,
          token,
          user: {
            id: createdId,
            role: 'participant',
            nama_lengkap,
            nomor_registrasi: nomorRegistrasi,
            email,
          },
        });
      } catch (error) {
        removeFilesSafely(allUploadedFiles);
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Terjadi kesalahan saat memproses pendaftaran.' });
      }
    },
  );

  // ---------------- PARTICIPANT AUTH ----------------
  router.post('/auth/login', (req: Request, res: Response) => {
    const identifier = cleanString(req.body?.identifier, 60).toUpperCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'Nomor Registrasi/NISN dan password wajib diisi.' });
      return;
    }

    const participant = db
      .prepare(
        'SELECT id, nomor_registrasi, nisn, nama_lengkap, email, password_hash FROM participants WHERE UPPER(nomor_registrasi) = ? OR nisn = ?',
      )
      .get(identifier, identifier) as
      | {
          id: number;
          nomor_registrasi: string;
          nisn: string;
          nama_lengkap: string;
          email: string;
          password_hash: string;
        }
      | undefined;

    if (!participant || !verifyPassword(password, participant.password_hash)) {
      res.status(401).json({ error: 'Nomor Registrasi/NISN atau password tidak sesuai.' });
      return;
    }

    const token = signSessionToken({
      role: 'participant',
      id: participant.id,
      email: participant.email,
    });
    setSessionCookie(res, token);

    res.json({
      token,
      user: {
        id: participant.id,
        role: 'participant',
        nama_lengkap: participant.nama_lengkap,
        nomor_registrasi: participant.nomor_registrasi,
        email: participant.email,
      },
    });
  });

  router.post('/auth/forgot-password', (req: Request, res: Response) => {
    const method = cleanString(req.body?.method, 20);
    const identifier = cleanString(req.body?.identifier, 60).toUpperCase();
    const newPassword = typeof req.body?.new_password === 'string' ? req.body.new_password : '';

    if (!identifier || newPassword.length < 6) {
      res.status(400).json({
        error: 'Nomor Registrasi/NISN dan password baru (minimal 6 karakter) wajib diisi.',
      });
      return;
    }

    const participant = db
      .prepare(
        'SELECT id, tanggal_lahir, no_whatsapp_ortu FROM participants WHERE UPPER(nomor_registrasi) = ? OR nisn = ?',
      )
      .get(identifier, identifier) as
      | { id: number; tanggal_lahir: string; no_whatsapp_ortu: string }
      | undefined;

    if (!participant) {
      res.status(404).json({ error: 'Data peserta dengan Nomor Registrasi/NISN tersebut tidak ditemukan.' });
      return;
    }

    if (method === 'identity') {
      const tanggalLahir = cleanString(req.body?.tanggal_lahir, 20);
      const waOrtuLast4 = cleanString(req.body?.wa_ortu_last4, 10);
      const storedLast4 = participant.no_whatsapp_ortu.slice(-4);

      if (
        !tanggalLahir ||
        !waOrtuLast4 ||
        !timingSafeEqualString(tanggalLahir, participant.tanggal_lahir) ||
        !timingSafeEqualString(waOrtuLast4, storedLast4)
      ) {
        res.status(401).json({
          error: 'Verifikasi identitas gagal. Periksa tanggal lahir dan 4 digit akhir WhatsApp orang tua.',
        });
        return;
      }
    } else if (method === 'code') {
      const recoveryCode = cleanString(req.body?.recovery_code, 30).toUpperCase();
      const resetRows = db
        .prepare(
          `SELECT id, code_hash, expires_at FROM password_resets
           WHERE participant_id = ? AND used = 0 ORDER BY id DESC LIMIT 5`,
        )
        .all(participant.id) as Array<{ id: number; code_hash: string; expires_at: string }>;

      const matched = resetRows.find(
        (r) => new Date(r.expires_at).getTime() > Date.now() && verifyPassword(recoveryCode, r.code_hash),
      );
      if (!matched) {
        res.status(401).json({ error: 'Kode pemulihan panitia tidak valid atau sudah kedaluwarsa.' });
        return;
      }
      db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(matched.id);
    } else {
      res.status(400).json({ error: 'Metode pemulihan tidak dikenali.' });
      return;
    }

    const newHash = hashPassword(newPassword);
    db.prepare("UPDATE participants SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
      newHash,
      participant.id,
    );

    res.json({ message: 'Password berhasil diperbarui. Silakan login dengan password baru Anda.' });
  });

  router.post('/auth/logout', (req: Request, res: Response) => {
    if (!verifyCsrfIfCookieAuth(req, res)) return;
    clearSessionCookie(res);
    res.json({ message: 'Berhasil keluar dari sesi.' });
  });

  router.get('/auth/me', (req: Request, res: Response) => {
    const token = extractToken(req);
    const payload = verifySessionToken(token);
    if (!payload) {
      res.json({ authenticated: false, user: null });
      return;
    }
    if (payload.role === 'participant') {
      const p = db
        .prepare('SELECT id, nomor_registrasi, nama_lengkap, email FROM participants WHERE id = ?')
        .get(payload.id) as
        | { id: number; nomor_registrasi: string; nama_lengkap: string; email: string }
        | undefined;
      if (!p) {
        res.json({ authenticated: false, user: null });
        return;
      }
      res.json({ authenticated: true, user: { ...p, role: 'participant' } });
      return;
    }

    const dbAdmin = db
      .prepare('SELECT id, nama, email FROM admins WHERE id = ?')
      .get(payload.id) as { id: number; nama: string; email: string } | undefined;

    res.json({
      authenticated: true,
      user: {
        id: dbAdmin?.id ?? payload.id,
        role: 'admin',
        email: dbAdmin?.email ?? payload.email,
        nama: dbAdmin?.nama ?? 'Panitia Administrator',
      },
    });
  });

  // ---------------- PARTICIPANT DASHBOARD ROUTES ----------------
  router.get('/participant/me', requireAuth('participant'), (req: AuthenticatedRequest, res: Response) => {
    const pid = req.sessionUser!.id;
    const participant = db
      .prepare(
        `SELECT
          id, nomor_registrasi, nisn, nik, nama_lengkap, tempat_lahir, tanggal_lahir,
          jenis_kelamin, agama, alamat_lengkap, desa_kelurahan, no_whatsapp, email,
          asal_sekolah_kategori, nama_sekolah, kelas, alamat_sekolah, nama_pembimbing,
          nama_ayah, nama_ibu, no_whatsapp_ortu, alamat_ortu,
          tinggi_badan, berat_badan, gangguan_penglihatan, menggunakan_kacamata, riwayat_kesehatan,
          status_pendaftaran, status_verifikasi_berkas, catatan_verifikasi, berkas_dikunci,
          created_at, updated_at
        FROM participants WHERE id = ?`,
      )
      .get(pid);

    if (!participant) {
      res.status(404).json({ error: 'Data peserta tidak ditemukan.' });
      return;
    }

    const documents = db
      .prepare('SELECT id, doc_type, original_name, mime_type, file_size, status, catatan, uploaded_at FROM documents WHERE participant_id = ?')
      .all(pid);
    const scores = db.prepare('SELECT * FROM selection_scores WHERE participant_id = ?').get(pid);
    const stages = db.prepare('SELECT * FROM selection_stages ORDER BY tahap_ke ASC').all() as Array<
      Record<string, unknown>
    >;
    const announcements = db
      .prepare('SELECT * FROM announcements WHERE is_published = 1 ORDER BY tanggal_publish DESC, id DESC')
      .all();
    const settings = getSettingsMap();

    res.json({
      participant,
      documents,
      scores,
      stages: stages.map((s) => ({ ...s, materi: JSON.parse(String(s.materi_json || '[]')) })),
      announcements,
      settings,
    });
  });

  router.put('/participant/me', requireAuth('participant'), (req: AuthenticatedRequest, res: Response) => {
    const pid = req.sessionUser!.id;
    const settings = getSettingsMap();
    const current = db
      .prepare('SELECT id, berkas_dikunci FROM participants WHERE id = ?')
      .get(pid) as { id: number; berkas_dikunci: number } | undefined;

    if (!current) {
      res.status(404).json({ error: 'Peserta tidak ditemukan.' });
      return;
    }
    if (settings.status_pendaftaran_portal === 'DITUTUP' || current.berkas_dikunci === 1) {
      res.status(403).json({
        error: 'Perubahan data sudah dikunci oleh panitia atau periode pendaftaran telah berakhir.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const nama_lengkap = cleanString(body.nama_lengkap, 120);
    const alamat_lengkap = cleanString(body.alamat_lengkap, 300);
    const desa_kelurahan = cleanString(body.desa_kelurahan, 80);
    const no_whatsapp = cleanString(body.no_whatsapp, 25);
    const email = cleanString(body.email, 120).toLowerCase();
    const kelas = cleanString(body.kelas, 20);
    const alamat_sekolah = cleanString(body.alamat_sekolah, 250);
    const nama_pembimbing = cleanString(body.nama_pembimbing, 120);
    const no_whatsapp_ortu = cleanString(body.no_whatsapp_ortu, 25);
    const alamat_ortu = cleanString(body.alamat_ortu, 300);
    const tinggi_badan = Number(body.tinggi_badan);
    const berat_badan = Number(body.berat_badan);
    const riwayat_kesehatan = cleanString(body.riwayat_kesehatan, 500);

    if (!nama_lengkap || !alamat_lengkap || !desa_kelurahan || !isValidIndonesianPhone(no_whatsapp) || !isValidEmail(email)) {
      res.status(400).json({ error: 'Periksa kembali kelengkapan nama, alamat, WhatsApp, dan email.' });
      return;
    }
    if (!isValidIndonesianPhone(no_whatsapp_ortu) || !Number.isFinite(tinggi_badan) || !Number.isFinite(berat_badan)) {
      res.status(400).json({ error: 'Nomor WhatsApp orang tua, tinggi badan, dan berat badan harus valid.' });
      return;
    }

    db.prepare(
      `UPDATE participants SET
        nama_lengkap = ?, alamat_lengkap = ?, desa_kelurahan = ?, no_whatsapp = ?, email = ?,
        kelas = ?, alamat_sekolah = ?, nama_pembimbing = ?, no_whatsapp_ortu = ?, alamat_ortu = ?,
        tinggi_badan = ?, berat_badan = ?, riwayat_kesehatan = ?, updated_at = datetime('now')
      WHERE id = ?`,
    ).run(
      nama_lengkap,
      alamat_lengkap,
      desa_kelurahan,
      normalizePhone(no_whatsapp),
      email,
      kelas,
      alamat_sekolah,
      nama_pembimbing,
      normalizePhone(no_whatsapp_ortu),
      alamat_ortu,
      tinggi_badan,
      berat_badan,
      riwayat_kesehatan,
      pid,
    );

    res.json({ message: 'Data pendaftaran berhasil diperbarui.' });
  });

  router.put(
    '/participant/documents/:docType',
    requireAuth('participant'),
    (req: AuthenticatedRequest, res: Response, next) => {
      uploadDocs.single('file')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err.message || 'Gagal mengunggah ulang dokumen.' });
          return;
        }
        next();
      });
    },
    (req: AuthenticatedRequest, res: Response) => {
      const pid = req.sessionUser!.id;
      const docType = cleanString(req.params.docType, 40) as DocType;
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'File belum dipilih.' });
        return;
      }

      if (!ALLOWED_DOC_TYPES.includes(docType)) {
        removeFilesSafely([file]);
        res.status(400).json({ error: 'Jenis dokumen tidak valid.' });
        return;
      }

      const settings = getSettingsMap();
      const participant = db
        .prepare('SELECT berkas_dikunci FROM participants WHERE id = ?')
        .get(pid) as { berkas_dikunci: number } | undefined;

      if (!participant || settings.status_pendaftaran_portal === 'DITUTUP' || participant.berkas_dikunci === 1) {
        removeFilesSafely([file]);
        res.status(403).json({ error: 'Pengubahan berkas sudah dikunci oleh panitia.' });
        return;
      }

      const oldDoc = db
        .prepare('SELECT id, stored_filename FROM documents WHERE participant_id = ? AND doc_type = ?')
        .get(pid, docType) as { id: number; stored_filename: string } | undefined;

      db.prepare(
        `UPDATE documents SET
          original_name = ?, stored_filename = ?, mime_type = ?, file_size = ?,
          status = 'MENUNGGU', catatan = '', uploaded_at = datetime('now')
        WHERE participant_id = ? AND doc_type = ?`,
      ).run(file.originalname, file.filename, file.mimetype, file.size, pid, docType);

      if (oldDoc) {
        const oldPath = path.resolve(privateDocsDir, path.basename(oldDoc.stored_filename));
        if (oldPath.startsWith(privateDocsDir + path.sep) && fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      res.json({ message: 'Dokumen berhasil diperbarui dan menunggu verifikasi panitia.' });
    },
  );

  // ---------------- PROTECTED DOCUMENT DOWNLOAD / PREVIEW ----------------
  router.get('/documents/:docId/file', requireAuth(), (req: AuthenticatedRequest, res: Response) => {
    const docId = Number(req.params.docId);
    if (!Number.isInteger(docId) || docId <= 0) {
      res.status(400).json({ error: 'ID dokumen tidak valid.' });
      return;
    }

    const doc = db
      .prepare('SELECT id, participant_id, stored_filename, mime_type, original_name FROM documents WHERE id = ?')
      .get(docId) as
      | { id: number; participant_id: number; stored_filename: string; mime_type: string; original_name: string }
      | undefined;

    if (!doc) {
      res.status(404).json({ error: 'Dokumen tidak ditemukan.' });
      return;
    }

    const user = req.sessionUser!;
    if (user.role !== 'admin' && user.id !== doc.participant_id) {
      res.status(403).json({ error: 'Akses ditolak. Dokumen ini bersifat rahasia milik peserta lain.' });
      return;
    }

    const safeName = path.basename(doc.stored_filename);
    const resolvedPath = path.resolve(privateDocsDir, safeName);
    if (!resolvedPath.startsWith(privateDocsDir + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Berkas fisik tidak ditemukan di penyimpanan.' });
      return;
    }

    res.setHeader('Content-Type', doc.mime_type);
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(resolvedPath);
  });

  // ---------------- ADMIN AUTH & FIRST-RUN SETUP ----------------
  router.get('/admin/status', (_req: Request, res: Response) => {
    const adminCount = (db.prepare('SELECT COUNT(*) as count FROM admins').get() as { count: number }).count;
    res.json({
      needsSetup: adminCount === 0,
      envManaged: false,
    });
  });

  router.post('/admin/setup', (req: Request, res: Response) => {
    const adminCount = (db.prepare('SELECT COUNT(*) as count FROM admins').get() as { count: number }).count;
    if (adminCount > 0) {
      res.status(403).json({ error: 'Akun administrator sudah diaktifkan sebelumnya.' });
      return;
    }

    const nama = cleanString(req.body?.nama, 100) || 'Panitia Paskibra Gunung Sindur';
    const email = cleanString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || password.length < 8) {
      res.status(400).json({ error: 'Email resmi valid dan password minimal 8 karakter wajib diisi.' });
      return;
    }

    const hash = hashPassword(password);
    const info = db
      .prepare('INSERT INTO admins (nama, email, password_hash) VALUES (?, ?, ?)')
      .run(nama, email, hash);
    const adminId = Number(info.lastInsertRowid);

    const token = signSessionToken({ role: 'admin', id: adminId, email });
    setSessionCookie(res, token);

    res.status(201).json({
      token,
      user: { id: adminId, role: 'admin', nama, email },
    });
  });

  router.post('/admin/login', (req: Request, res: Response) => {
    const email = cleanString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!password) {
      res.status(400).json({ error: 'Email dan password administrator wajib diisi.' });
      return;
    }

    if (email) {
      const admin = db
        .prepare('SELECT id, nama, email, password_hash FROM admins WHERE email = ?')
        .get(email) as { id: number; nama: string; email: string; password_hash: string } | undefined;

      if (admin && verifyPassword(password, admin.password_hash)) {
        const token = signSessionToken({ role: 'admin', id: admin.id, email: admin.email });
        setSessionCookie(res, token);

        res.json({
          token,
          user: { id: admin.id, role: 'admin', nama: admin.nama, email: admin.email },
        });
        return;
      }
    }

    const adminCount = (db.prepare('SELECT COUNT(*) as count FROM admins').get() as { count: number }).count;
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

    if (adminCount === 0 && envPasscode) {
      const emailMatches = !envEmail || email === envEmail;
      if (emailMatches && timingSafeEqualString(password, envPasscode)) {
        const adminEmail = envEmail || email || 'panitia@gunungsindur.local';
        const token = signSessionToken({ role: 'admin', id: 1, email: adminEmail });
        setSessionCookie(res, token);
        res.json({
          token,
          user: { id: 1, role: 'admin', nama: 'Administrator Panitia', email: adminEmail },
        });
        return;
      }
    }

    res.status(401).json({ error: 'Email atau kata sandi administrator salah.' });
  });

  router.put('/admin/account', requireAuth('admin'), (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const nama = cleanString(body.nama, 100);
    const email = cleanString(body.email, 120).toLowerCase();
    const currentPassword = typeof body.current_password === 'string' ? body.current_password : '';
    const newPassword = typeof body.new_password === 'string' ? body.new_password : '';

    if (!nama || !isValidEmail(email)) {
      res.status(400).json({ error: 'Nama panitia dan email resmi yang valid wajib diisi.' });
      return;
    }

    if (newPassword && newPassword.length < 8) {
      res.status(400).json({ error: 'Password baru minimal 8 karakter.' });
      return;
    }

    const existing = db
      .prepare('SELECT id, nama, email, password_hash FROM admins WHERE id = ?')
      .get(req.sessionUser!.id) as
      | { id: number; nama: string; email: string; password_hash: string }
      | undefined;

    if (existing) {
      if (!currentPassword || !verifyPassword(currentPassword, existing.password_hash)) {
        res.status(401).json({ error: 'Password saat ini tidak sesuai.' });
        return;
      }

      const duplicate = db
        .prepare('SELECT id FROM admins WHERE email = ? AND id != ?')
        .get(email, existing.id);
      if (duplicate) {
        res.status(409).json({ error: 'Email tersebut sudah digunakan akun admin lain.' });
        return;
      }

      const nextHash = newPassword ? hashPassword(newPassword) : existing.password_hash;
      db.prepare('UPDATE admins SET nama = ?, email = ?, password_hash = ? WHERE id = ?').run(
        nama,
        email,
        nextHash,
        existing.id,
      );

      const token = signSessionToken({ role: 'admin', id: existing.id, email });
      setSessionCookie(res, token);
      res.json({
        message: 'Email dan password resmi panitia berhasil diperbarui.',
        token,
        user: { id: existing.id, role: 'admin', nama, email },
      });
      return;
    }

    if (!newPassword) {
      res.status(400).json({ error: 'Password baru minimal 8 karakter wajib diisi.' });
      return;
    }

    const nextHash = hashPassword(newPassword);
    const info = db
      .prepare('INSERT INTO admins (nama, email, password_hash) VALUES (?, ?, ?)')
      .run(nama, email, nextHash);
    const adminId = Number(info.lastInsertRowid);
    const token = signSessionToken({ role: 'admin', id: adminId, email });
    setSessionCookie(res, token);
    res.json({
      message: 'Akun resmi panitia berhasil disimpan.',
      token,
      user: { id: adminId, role: 'admin', nama, email },
    });
  });

  // ---------------- ADMIN MANAGEMENT ROUTES ----------------
  router.get('/admin/stats', requireAuth('admin'), (_req: AuthenticatedRequest, res: Response) => {
    const summary = db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM participants) as totalPendaftar,
          (SELECT COUNT(*) FROM participants WHERE status_verifikasi_berkas = 'TERVERIFIKASI') as terverifikasi,
          (SELECT COUNT(*) FROM selection_scores WHERE twk_status != 'BELUM' OR parade_status != 'BELUM' OR pbb_status != 'BELUM' OR kesehatan_status != 'BELUM' OR jasmani_status != 'BELUM' OR wawancara_status != 'BELUM') as mengikutiSeleksi,
          (SELECT COUNT(*) FROM selection_scores WHERE status_akhir = 'LOLOS') as lolos,
          (SELECT COUNT(*) FROM selection_scores WHERE status_akhir = 'TIDAK_LOLOS') as tidakLolos,
          (SELECT COUNT(*) FROM selection_scores WHERE status_akhir = 'MENUNGGU_HASIL') as menungguHasil`,
      )
      .get();

    const bySchool = db
      .prepare(
        `SELECT nama_sekolah as sekolah, COUNT(*) as jumlah
         FROM participants
         GROUP BY nama_sekolah
         ORDER BY jumlah DESC`,
      )
      .all();

    const byVerification = db
      .prepare(
        `SELECT status_verifikasi_berkas as status, COUNT(*) as jumlah
         FROM participants
         GROUP BY status_verifikasi_berkas`,
      )
      .all();

    res.json({ summary, bySchool, byVerification });
  });

  router.get('/admin/participants', requireAuth('admin'), (req: AuthenticatedRequest, res: Response) => {
    const q = cleanString(req.query.q, 100).toLowerCase();
    const sekolah = cleanString(req.query.sekolah, 160);
    const status = cleanString(req.query.status, 40);

    const rows = db
      .prepare(
        `SELECT
          p.id, p.nomor_registrasi, p.nisn, p.nik, p.nama_lengkap, p.tempat_lahir, p.tanggal_lahir,
          p.jenis_kelamin, p.agama, p.alamat_lengkap, p.desa_kelurahan, p.no_whatsapp, p.email,
          p.asal_sekolah_kategori, p.nama_sekolah, p.kelas, p.alamat_sekolah, p.nama_pembimbing,
          p.nama_ayah, p.nama_ibu, p.no_whatsapp_ortu, p.alamat_ortu,
          p.tinggi_badan, p.berat_badan, p.gangguan_penglihatan, p.menggunakan_kacamata, p.riwayat_kesehatan,
          p.status_pendaftaran, p.status_verifikasi_berkas, p.catatan_verifikasi, p.berkas_dikunci,
          p.created_at, p.updated_at,
          s.twk_nilai, s.twk_status, s.twk_catatan,
          s.kepribadian_nilai, s.kepribadian_status, s.kepribadian_catatan,
          s.kesehatan_tinggi, s.kesehatan_berat, s.kesehatan_mata, s.kesehatan_tulang_belakang,
          s.kesehatan_telapak_kaki, s.kesehatan_mental, s.kesehatan_status, s.kesehatan_catatan_rahasia,
          s.parade_nilai, s.parade_status, s.parade_catatan,
          s.pbb_nilai, s.pbb_status, s.pbb_catatan,
          s.jasmani_pushup, s.jasmani_situp, s.jasmani_lari, s.jasmani_nilai, s.jasmani_status, s.jasmani_catatan,
          s.wawancara_nilai, s.wawancara_status, s.wawancara_catatan,
          s.status_akhir, s.pesan_panitia, s.lokasi_ujian, s.ruang_ujian
        FROM participants p
        LEFT JOIN selection_scores s ON s.participant_id = p.id
        ORDER BY p.created_at DESC, p.id DESC`,
      )
      .all() as Array<Record<string, unknown>>;

    const docs = db
      .prepare('SELECT id, participant_id, doc_type, original_name, mime_type, file_size, status, catatan, uploaded_at FROM documents')
      .all() as Array<{ participant_id: number } & Record<string, unknown>>;

    const docsByParticipant = new Map<number, Array<Record<string, unknown>>>();
    for (const d of docs) {
      const list = docsByParticipant.get(d.participant_id) || [];
      list.push(d);
      docsByParticipant.set(d.participant_id, list);
    }

    const filtered = rows
      .filter((r) => {
        if (q) {
          const hay = `${r.nama_lengkap} ${r.nisn} ${r.nomor_registrasi} ${r.nik}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (sekolah && sekolah !== 'SEMUA') {
          if (r.asal_sekolah_kategori !== sekolah && r.nama_sekolah !== sekolah) return false;
        }
        if (status && status !== 'SEMUA') {
          if (r.status_verifikasi_berkas !== status && r.status_akhir !== status) return false;
        }
        return true;
      })
      .map((r) => ({
        ...r,
        documents: docsByParticipant.get(Number(r.id)) || [],
      }));

    res.json({ participants: filtered });
  });

  router.put('/admin/participants/:id', requireAuth('admin'), (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID peserta tidak valid.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM participants WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Peserta tidak ditemukan.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const nama_lengkap = cleanString(body.nama_lengkap, 120);
    const nama_sekolah = cleanString(body.nama_sekolah, 160);
    const kelas = cleanString(body.kelas, 20);
    const no_whatsapp = cleanString(body.no_whatsapp, 25);
    const status_pendaftaran = cleanString(body.status_pendaftaran, 30) || 'TERDAFTAR';
    const status_verifikasi_berkas = cleanString(body.status_verifikasi_berkas, 30) || 'MENUNGGU';
    const catatan_verifikasi = cleanString(body.catatan_verifikasi, 400);
    const berkas_dikunci = body.berkas_dikunci ? 1 : 0;

    const tx = db.transaction(() => {
      db.prepare(
        `UPDATE participants SET
          nama_lengkap = COALESCE(NULLIF(?, ''), nama_lengkap),
          nama_sekolah = COALESCE(NULLIF(?, ''), nama_sekolah),
          kelas = COALESCE(NULLIF(?, ''), kelas),
          no_whatsapp = COALESCE(NULLIF(?, ''), no_whatsapp),
          status_pendaftaran = ?,
          status_verifikasi_berkas = ?,
          catatan_verifikasi = ?,
          berkas_dikunci = ?,
          updated_at = datetime('now')
        WHERE id = ?`,
      ).run(
        nama_lengkap,
        nama_sekolah,
        kelas,
        no_whatsapp,
        status_pendaftaran,
        status_verifikasi_berkas,
        catatan_verifikasi,
        berkas_dikunci,
        id,
      );

      if (Array.isArray(body.docUpdates)) {
        const updateDoc = db.prepare('UPDATE documents SET status = ?, catatan = ? WHERE id = ? AND participant_id = ?');
        for (const item of body.docUpdates as Array<{ id: number; status: string; catatan?: string }>) {
          if (item && Number.isInteger(item.id)) {
            updateDoc.run(cleanString(item.status, 30) || 'MENUNGGU', cleanString(item.catatan, 250), item.id, id);
          }
        }
      }
    });

    tx();
    res.json({ message: 'Data peserta dan status verifikasi berkas berhasil diperbarui.' });
  });

  router.put('/admin/participants/:id/scores', requireAuth('admin'), (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID peserta tidak valid.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const toNullableInt = (v: unknown): number | null => {
      if (v === '' || v === null || v === undefined) return null;
      const n = Number(v);
      return Number.isFinite(n) ? Math.round(n) : null;
    };

    db.prepare(
      `UPDATE selection_scores SET
        twk_nilai = ?, twk_status = ?, twk_catatan = ?,
        kepribadian_nilai = ?, kepribadian_status = ?, kepribadian_catatan = ?,
        kesehatan_tinggi = ?, kesehatan_berat = ?, kesehatan_mata = ?,
        kesehatan_tulang_belakang = ?, kesehatan_telapak_kaki = ?, kesehatan_mental = ?,
        kesehatan_status = ?, kesehatan_catatan_rahasia = ?,
        parade_nilai = ?, parade_status = ?, parade_catatan = ?,
        pbb_nilai = ?, pbb_status = ?, pbb_catatan = ?,
        jasmani_pushup = ?, jasmani_situp = ?, jasmani_lari = ?,
        jasmani_nilai = ?, jasmani_status = ?, jasmani_catatan = ?,
        wawancara_nilai = ?, wawancara_status = ?, wawancara_catatan = ?,
        status_akhir = ?, pesan_panitia = ?, lokasi_ujian = ?, ruang_ujian = ?,
        updated_at = datetime('now')
      WHERE participant_id = ?`,
    ).run(
      toNullableInt(body.twk_nilai),
      cleanString(body.twk_status, 20) || 'BELUM',
      cleanString(body.twk_catatan, 300),
      toNullableInt(body.kepribadian_nilai),
      cleanString(body.kepribadian_status, 20) || 'BELUM',
      cleanString(body.kepribadian_catatan, 300),
      toNullableInt(body.kesehatan_tinggi),
      toNullableInt(body.kesehatan_berat),
      cleanString(body.kesehatan_mata, 120),
      cleanString(body.kesehatan_tulang_belakang, 120),
      cleanString(body.kesehatan_telapak_kaki, 120),
      cleanString(body.kesehatan_mental, 120),
      cleanString(body.kesehatan_status, 20) || 'BELUM',
      cleanString(body.kesehatan_catatan_rahasia, 500),
      toNullableInt(body.parade_nilai),
      cleanString(body.parade_status, 20) || 'BELUM',
      cleanString(body.parade_catatan, 300),
      toNullableInt(body.pbb_nilai),
      cleanString(body.pbb_status, 20) || 'BELUM',
      cleanString(body.pbb_catatan, 300),
      toNullableInt(body.jasmani_pushup),
      toNullableInt(body.jasmani_situp),
      cleanString(body.jasmani_lari, 60),
      toNullableInt(body.jasmani_nilai),
      cleanString(body.jasmani_status, 20) || 'BELUM',
      cleanString(body.jasmani_catatan, 300),
      toNullableInt(body.wawancara_nilai),
      cleanString(body.wawancara_status, 20) || 'BELUM',
      cleanString(body.wawancara_catatan, 300),
      cleanString(body.status_akhir, 30) || 'MENUNGGU_HASIL',
      cleanString(body.pesan_panitia, 500),
      cleanString(body.lokasi_ujian, 160) || 'Aula Kecamatan Gunung Sindur',
      cleanString(body.ruang_ujian, 80) || 'Ditentukan Panitia',
      id,
    );

    res.json({ message: 'Hasil seleksi peserta berhasil disimpan.' });
  });

  router.post(
    '/admin/participants/:id/recovery-code',
    requireAuth('admin'),
    (req: AuthenticatedRequest, res: Response) => {
      const id = Number(req.params.id);
      const participant = db.prepare('SELECT id, nomor_registrasi, nama_lengkap FROM participants WHERE id = ?').get(id) as
        | { id: number; nomor_registrasi: string; nama_lengkap: string }
        | undefined;
      if (!participant) {
        res.status(404).json({ error: 'Peserta tidak ditemukan.' });
        return;
      }

      const rawCode = `GS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const codeHash = hashPassword(rawCode);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

      db.prepare('INSERT INTO password_resets (participant_id, code_hash, expires_at) VALUES (?, ?, ?)').run(
        id,
        codeHash,
        expiresAt,
      );

      res.json({
        recovery_code: rawCode,
        expires_at: expiresAt,
        participant_name: participant.nama_lengkap,
        nomor_registrasi: participant.nomor_registrasi,
      });
    },
  );

  router.delete('/admin/participants/:id', requireAuth('admin'), (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID peserta tidak valid.' });
      return;
    }

    const docs = db
      .prepare('SELECT stored_filename FROM documents WHERE participant_id = ?')
      .all(id) as Array<{ stored_filename: string }>;

    const result = db.prepare('DELETE FROM participants WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Peserta tidak ditemukan.' });
      return;
    }

    for (const doc of docs) {
      const resolved = path.resolve(privateDocsDir, path.basename(doc.stored_filename));
      if (resolved.startsWith(privateDocsDir + path.sep) && fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
    }

    res.json({ message: 'Data peserta dan berkas terkait berhasil dihapus.' });
  });

  // Stages management
  router.put('/admin/stages/:id', requireAuth('admin'), (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    const judul = cleanString(req.body?.judul, 160);
    const jadwal_tanggal = cleanString(req.body?.jadwal_tanggal, 160);
    const lokasi = cleanString(req.body?.lokasi, 200);
    const ketentuan = cleanString(req.body?.ketentuan, 600);
    const materi = Array.isArray(req.body?.materi)
      ? req.body.materi.map((m: unknown) => cleanString(m, 200)).filter(Boolean)
      : null;

    if (!judul || !jadwal_tanggal || !lokasi) {
      res.status(400).json({ error: 'Judul, jadwal, dan lokasi tahapan wajib diisi.' });
      return;
    }

    if (materi) {
      db.prepare(
        'UPDATE selection_stages SET judul = ?, jadwal_tanggal = ?, lokasi = ?, ketentuan = ?, materi_json = ? WHERE id = ?',
      ).run(judul, jadwal_tanggal, lokasi, ketentuan, JSON.stringify(materi), id);
    } else {
      db.prepare('UPDATE selection_stages SET judul = ?, jadwal_tanggal = ?, lokasi = ?, ketentuan = ? WHERE id = ?').run(
        judul,
        jadwal_tanggal,
        lokasi,
        ketentuan,
        id,
      );
    }

    res.json({ message: 'Tahapan seleksi berhasil diperbarui.' });
  });

  // Announcements management
  router.get('/admin/announcements', requireAuth('admin'), (_req: AuthenticatedRequest, res: Response) => {
    const rows = db.prepare('SELECT * FROM announcements ORDER BY tanggal_publish DESC, id DESC').all();
    res.json({ announcements: rows });
  });

  router.post('/admin/announcements', requireAuth('admin'), (req: AuthenticatedRequest, res: Response) => {
    const judul = cleanString(req.body?.judul, 180);
    const kategori = cleanString(req.body?.kategori, 60) || 'Informasi Resmi';
    const ringkasan = cleanString(req.body?.ringkasan, 300);
    const isi = cleanString(req.body?.isi, 3000);
    const tanggal_publish = cleanString(req.body?.tanggal_publish, 20) || new Date().toISOString().slice(0, 10);
    const is_published = req.body?.is_published === false ? 0 : 1;

    if (!judul || !ringkasan || !isi) {
      res.status(400).json({ error: 'Judul, ringkasan, dan isi pengumuman wajib diisi.' });
      return;
    }

    const info = db
      .prepare(
        'INSERT INTO announcements (judul, kategori, ringkasan, isi, tanggal_publish, is_published) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(judul, kategori, ringkasan, isi, tanggal_publish, is_published);

    res.status(201).json({ id: Number(info.lastInsertRowid), message: 'Pengumuman berhasil diterbitkan.' });
  });

  router.put('/admin/announcements/:id', requireAuth('admin'), (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    const judul = cleanString(req.body?.judul, 180);
    const kategori = cleanString(req.body?.kategori, 60) || 'Informasi Resmi';
    const ringkasan = cleanString(req.body?.ringkasan, 300);
    const isi = cleanString(req.body?.isi, 3000);
    const tanggal_publish = cleanString(req.body?.tanggal_publish, 20) || new Date().toISOString().slice(0, 10);
    const is_published = req.body?.is_published === false ? 0 : 1;

    db.prepare(
      'UPDATE announcements SET judul = ?, kategori = ?, ringkasan = ?, isi = ?, tanggal_publish = ?, is_published = ? WHERE id = ?',
    ).run(judul, kategori, ringkasan, isi, tanggal_publish, is_published, id);

    res.json({ message: 'Pengumuman berhasil diperbarui.' });
  });

  router.delete('/admin/announcements/:id', requireAuth('admin'), (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
    res.json({ message: 'Pengumuman berhasil dihapus.' });
  });

  // Settings management
  router.put('/admin/settings', requireAuth('admin'), (req: AuthenticatedRequest, res: Response) => {
    const updates = req.body as Record<string, unknown>;
    const allowedKeys = new Set([
      'periode_pendaftaran',
      'status_pendaftaran_portal',
      'batas_edit_peserta',
      'hasil_diumumkan',
      'persyaratan_umum',
      'sejarah_indonesia',
      'sejarah_gunung_sindur',
      'sekretariat_nama',
      'sekretariat_wilayah',
      'sekretariat_alamat',
      'sekretariat_whatsapp',
      'sekretariat_email',
      'sekretariat_jam',
      'sekretariat_maps_url',
      'sekretariat_maps_link',
    ]);

    for (const urlKey of ['sekretariat_maps_url', 'sekretariat_maps_link']) {
      if (updates[urlKey] !== undefined && !isSafeHttpUrl(cleanString(updates[urlKey], 500))) {
        res.status(400).json({ error: 'Tautan peta harus berupa URL http/https yang valid.' });
        return;
      }
    }

    const upsert = db.prepare(
      'INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    );
    const tx = db.transaction(() => {
      for (const [key, val] of Object.entries(updates)) {
        if (allowedKeys.has(key)) {
          upsert.run(key, cleanString(val, 5000));
        }
      }
    });
    tx();

    res.json({ message: 'Pengaturan website berhasil disimpan.', settings: getSettingsMap() });
  });

  // Gallery management
  router.post(
    '/admin/gallery',
    requireAuth('admin'),
    (req: AuthenticatedRequest, res: Response, next) => {
      uploadGallery.single('image')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err.message || 'Gagal mengunggah gambar galeri.' });
          return;
        }
        next();
      });
    },
    (req: AuthenticatedRequest, res: Response) => {
      const judul = cleanString(req.body?.judul, 150);
      const deskripsi = cleanString(req.body?.deskripsi, 400);
      const tahun = cleanString(req.body?.tahun, 10) || String(new Date().getFullYear());
      const file = req.file;
      let image_url = cleanString(req.body?.image_url, 400);

      if (file) {
        image_url = `/api/public/gallery-image/${file.filename}`;
      } else if (!image_url || (!image_url.startsWith('/src/assets/') && !isSafeHttpUrl(image_url))) {
        res.status(400).json({ error: 'Unggah file foto atau masukkan URL gambar yang valid.' });
        return;
      }

      if (!judul || !deskripsi) {
        if (file) removeFilesSafely([file]);
        res.status(400).json({ error: 'Judul dan deskripsi dokumentasi wajib diisi.' });
        return;
      }

      const info = db
        .prepare('INSERT INTO gallery_items (judul, deskripsi, image_url, tahun) VALUES (?, ?, ?, ?)')
        .run(judul, deskripsi, image_url, tahun);

      res.status(201).json({
        id: Number(info.lastInsertRowid),
        judul,
        deskripsi,
        image_url,
        tahun,
      });
    },
  );

  router.delete('/admin/gallery/:id', requireAuth('admin'), (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    const item = db.prepare('SELECT image_url FROM gallery_items WHERE id = ?').get(id) as
      | { image_url: string }
      | undefined;

    db.prepare('DELETE FROM gallery_items WHERE id = ?').run(id);

    if (item && item.image_url.startsWith('/api/public/gallery-image/')) {
      const filename = path.basename(item.image_url);
      const resolved = path.resolve(publicGalleryDir, filename);
      if (resolved.startsWith(publicGalleryDir + path.sep) && fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
    }

    res.json({ message: 'Foto dokumentasi berhasil dihapus.' });
  });

  return router;
}
