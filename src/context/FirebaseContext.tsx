import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type {
  Announcement,
  ParticipantProfile,
  SelectionScore,
  SelectionStage,
  SiteSettings,
} from '../types';

export const BOOTSTRAP_ADMIN_EMAIL = 'daffa99nhd@gmail.com';

export interface CloudParticipantBundle {
  nomorRegistrasi: string;
  namaLengkap: string;
  namaSekolah: string;
  kelas: string;
  statusVerifikasiBerkas: string;
  statusAkhir: string;
  email: string;
  noWhatsapp: string;
  desaKelurahan: string;
}

export interface CloudPortalConfig {
  statusPendaftaran: string;
  periodePendaftaran: string;
  totalPendaftar: number;
  totalTerverifikasi: number;
  stagesCount: number;
  stageTitles: string[];
}

export interface CloudAnnouncement {
  id: string;
  judul: string;
  kategori: string;
  ringkasan: string;
  tanggalPublish: string;
}

interface FirebaseContextValue {
  firebaseUser: User | null;
  authReady: boolean;
  isFirebaseAdmin: boolean;
  firebaseLoading: boolean;
  cloudRegistration: CloudParticipantBundle | null;
  cloudPortalConfig: CloudPortalConfig | null;
  cloudAnnouncements: CloudAnnouncement[];
  signInWithGoogle: () => Promise<User>;
  signOutFirebase: () => Promise<void>;
  loadCloudRegistration: () => Promise<CloudParticipantBundle | null>;
  syncParticipantToCloud: (
    participant: ParticipantProfile,
    scores: SelectionScore | null,
  ) => Promise<CloudParticipantBundle>;
  loadCloudPublicPortal: () => Promise<void>;
  syncPortalAndAnnouncementsToCloud: (params: {
    settings: SiteSettings;
    stages: SelectionStage[];
    counts: { totalPendaftar: number; terverifikasi: number };
    announcements: Announcement[];
  }) => Promise<number>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function clampStr(value: string | undefined | null, fallback: string, minLen: number, maxLen: number): string {
  const cleaned = (value || '').trim();
  const base = cleaned.length >= minLen ? cleaned : fallback;
  return base.slice(0, maxLen);
}

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [firebaseLoading, setFirebaseLoading] = useState(false);
  const [cloudRegistration, setCloudRegistration] = useState<CloudParticipantBundle | null>(null);
  const [cloudPortalConfig, setCloudPortalConfig] = useState<CloudPortalConfig | null>(null);
  const [cloudAnnouncements, setCloudAnnouncements] = useState<CloudAnnouncement[]>([]);
  const ensureInFlightRef = useRef<Map<string, Promise<boolean>>>(new Map());

  const ensureUserProfileAndAdminFlag = useCallback(async (user: User): Promise<boolean> => {
    if (!user.emailVerified) {
      setIsFirebaseAdmin(false);
      return false;
    }

    const existingPromise = ensureInFlightRef.current.get(user.uid);
    if (existingPromise) {
      return existingPromise;
    }

    const run = (async (): Promise<boolean> => {
      const userPath = `users/${user.uid}`;
      const adminPath = `admins/${user.uid}`;
      const isBootstrapAdmin = user.email === BOOTSTRAP_ADMIN_EMAIL;

      let adminExists = false;
      try {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        adminExists = adminSnap.exists();
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, adminPath);
      }

      const resolvedAdmin = isBootstrapAdmin || adminExists;

      if (isBootstrapAdmin && !adminExists && user.email) {
        try {
          await setDoc(doc(db, 'admins', user.uid), {
            uid: user.uid,
            email: clampStr(user.email, BOOTSTRAP_ADMIN_EMAIL, 3, 150),
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, adminPath);
        }
      }

      try {
        const userSnap = await getDoc(doc(db, 'users', user.uid));
        const safeName = clampStr(user.displayName || user.email, 'Pengguna Paskibra', 1, 120);
        if (!userSnap.exists()) {
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            displayName: safeName,
            role: resolvedAdmin ? 'admin' : 'participant',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      }

      setIsFirebaseAdmin(resolvedAdmin);
      return resolvedAdmin;
    })();

    ensureInFlightRef.current.set(user.uid, run);
    try {
      return await run;
    } finally {
      if (ensureInFlightRef.current.get(user.uid) === run) {
        ensureInFlightRef.current.delete(user.uid);
      }
    }
  }, []);

  const loadCloudPublicPortal = useCallback(async () => {
    const configPath = 'portal_public/config';
    try {
      const configSnap = await getDoc(doc(db, 'portal_public', 'config'));
      if (configSnap.exists()) {
        const d = configSnap.data();
        setCloudPortalConfig({
          statusPendaftaran: String(d.statusPendaftaran || ''),
          periodePendaftaran: String(d.periodePendaftaran || ''),
          totalPendaftar: Number(d.totalPendaftar || 0),
          totalTerverifikasi: Number(d.totalTerverifikasi || 0),
          stagesCount: Number(d.stagesCount || 6),
          stageTitles: Array.isArray(d.stageTitles) ? d.stageTitles.map(String) : [],
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, configPath);
    }

    const annPath = 'announcements';
    try {
      const q = query(collection(db, 'announcements'), where('isPublished', '==', true), limit(20));
      const snap = await getDocs(q);
      setCloudAnnouncements(
        snap.docs.map((item) => {
          const d = item.data();
          return {
            id: item.id,
            judul: String(d.judul || ''),
            kategori: String(d.kategori || ''),
            ringkasan: String(d.ringkasan || ''),
            tanggalPublish: String(d.tanggalPublish || ''),
          };
        }),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, annPath);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setFirebaseUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void ensureUserProfileAndAdminFlag(nextUser).catch(() => {
          // Structured error already logged by handleFirestoreError
        });
      } else {
        setIsFirebaseAdmin(false);
        setCloudRegistration(null);
      }
    });
    return unsub;
  }, [ensureUserProfileAndAdminFlag]);

  const signInWithGoogle = useCallback(async (): Promise<User> => {
    setFirebaseLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await ensureUserProfileAndAdminFlag(result.user);
      return result.user;
    } finally {
      setFirebaseLoading(false);
    }
  }, [ensureUserProfileAndAdminFlag]);

  const signOutFirebase = useCallback(async (): Promise<void> => {
    setFirebaseLoading(true);
    try {
      await signOut(auth);
      setIsFirebaseAdmin(false);
      setCloudRegistration(null);
    } finally {
      setFirebaseLoading(false);
    }
  }, []);

  const loadCloudRegistration = useCallback(async (): Promise<CloudParticipantBundle | null> => {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) return null;

    const summaryPath = `registrations/${user.uid}`;
    let summarySnap;
    try {
      summarySnap = await getDoc(doc(db, 'registrations', user.uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, summaryPath);
    }

    if (!summarySnap.exists()) {
      setCloudRegistration(null);
      return null;
    }

    const sData = summarySnap.data();
    const privatePath = `registrations/${user.uid}/private/contact`;
    let pData: Record<string, unknown> = {};
    try {
      const privateSnap = await getDoc(doc(db, 'registrations', user.uid, 'private', 'contact'));
      if (privateSnap.exists()) {
        pData = privateSnap.data();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, privatePath);
    }

    const bundle: CloudParticipantBundle = {
      nomorRegistrasi: String(sData.nomorRegistrasi || ''),
      namaLengkap: String(sData.namaLengkap || ''),
      namaSekolah: String(sData.namaSekolah || ''),
      kelas: String(sData.kelas || ''),
      statusVerifikasiBerkas: String(sData.statusVerifikasiBerkas || 'MENUNGGU'),
      statusAkhir: String(sData.statusAkhir || 'MENUNGGU_HASIL'),
      email: String(pData.email || ''),
      noWhatsapp: String(pData.noWhatsapp || ''),
      desaKelurahan: String(pData.desaKelurahan || ''),
    };

    setCloudRegistration(bundle);
    return bundle;
  }, []);

  const syncParticipantToCloud = useCallback(
    async (participant: ParticipantProfile, scores: SelectionScore | null): Promise<CloudParticipantBundle> => {
      const user = auth.currentUser;
      if (!user || !user.emailVerified) {
        throw new Error('Silakan hubungkan akun Google terverifikasi terlebih dahulu.');
      }

      setFirebaseLoading(true);
      try {
        const uid = user.uid;
        const summaryRef = doc(db, 'registrations', uid);
        const privateRef = doc(db, 'registrations', uid, 'private', 'contact');
        const summaryPath = `registrations/${uid}`;

        const safeNomor = clampStr(
          participant.nomor_registrasi.replace(/[^a-zA-Z0-9_\-]/g, '-'),
          'PPK-2026',
          4,
          40,
        );
        const safeNama = clampStr(participant.nama_lengkap, 'Peserta Paskibra', 2, 120);
        const safeSekolah = clampStr(participant.nama_sekolah, 'Sekolah Gunung Sindur', 2, 160);
        const safeKelas = clampStr(participant.kelas, 'X', 1, 20);
        const safeEmail = clampStr(participant.email || user.email, 'peserta@paskibra.id', 3, 150);
        const rawWa = (participant.no_whatsapp || '').trim();
        const safeWa = rawWa.length >= 6 ? rawWa.slice(0, 30) : '0800000000';
        const safeDesa = clampStr(participant.desa_kelurahan, 'Gunung Sindur', 2, 80);

        let summarySnap;
        try {
          summarySnap = await getDoc(summaryRef);
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, summaryPath);
        }

        const batch = writeBatch(db);
        if (!summarySnap.exists()) {
          batch.set(summaryRef, {
            ownerUid: uid,
            nomorRegistrasi: safeNomor,
            namaLengkap: safeNama,
            namaSekolah: safeSekolah,
            kelas: safeKelas,
            statusVerifikasiBerkas: isFirebaseAdmin ? participant.status_verifikasi_berkas : 'MENUNGGU',
            statusAkhir: isFirebaseAdmin ? scores?.status_akhir || 'MENUNGGU_HASIL' : 'MENUNGGU_HASIL',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(privateRef, {
            ownerUid: uid,
            email: safeEmail,
            noWhatsapp: safeWa,
            desaKelurahan: safeDesa,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const existingSummary = summarySnap.data();
          const canParticipantUpdateSummary = isFirebaseAdmin || existingSummary.statusAkhir === 'MENUNGGU_HASIL';
          if (canParticipantUpdateSummary) {
            if (isFirebaseAdmin) {
              batch.update(summaryRef, {
                nomorRegistrasi: safeNomor,
                namaLengkap: safeNama,
                namaSekolah: safeSekolah,
                kelas: safeKelas,
                statusVerifikasiBerkas: participant.status_verifikasi_berkas,
                statusAkhir: scores?.status_akhir || 'MENUNGGU_HASIL',
                updatedAt: serverTimestamp(),
              });
            } else {
              batch.update(summaryRef, {
                nomorRegistrasi: safeNomor,
                namaLengkap: safeNama,
                namaSekolah: safeSekolah,
                kelas: safeKelas,
                updatedAt: serverTimestamp(),
              });
            }
          }

          let privateSnap;
          try {
            privateSnap = await getDoc(privateRef);
          } catch (error) {
            handleFirestoreError(error, OperationType.GET, `registrations/${uid}/private/contact`);
          }

          if (privateSnap.exists()) {
            batch.update(privateRef, {
              email: safeEmail,
              noWhatsapp: safeWa,
              desaKelurahan: safeDesa,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(privateRef, {
              ownerUid: uid,
              email: safeEmail,
              noWhatsapp: safeWa,
              desaKelurahan: safeDesa,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }

        try {
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, summaryPath);
        }

        const refreshed = await loadCloudRegistration();
        if (!refreshed) {
          throw new Error('Data berhasil dikirim namun gagal dimuat ulang dari Firestore.');
        }
        return refreshed;
      } finally {
        setFirebaseLoading(false);
      }
    },
    [isFirebaseAdmin, loadCloudRegistration],
  );

  const syncPortalAndAnnouncementsToCloud = useCallback(
    async ({
      settings,
      stages,
      counts,
      announcements,
    }: {
      settings: SiteSettings;
      stages: SelectionStage[];
      counts: { totalPendaftar: number; terverifikasi: number };
      announcements: Announcement[];
    }): Promise<number> => {
      const user = auth.currentUser;
      if (!user || !user.emailVerified || !isFirebaseAdmin) {
        throw new Error(
          `Login dengan akun Google administrator terverifikasi (${BOOTSTRAP_ADMIN_EMAIL}) diperlukan untuk sinkronisasi ke Cloud Firestore.`,
        );
      }

      setFirebaseLoading(true);
      try {
        const totalPendaftar = Math.max(0, Math.min(1000000, Math.trunc(counts.totalPendaftar || 0)));
        const totalTerverifikasi = Math.max(
          0,
          Math.min(totalPendaftar, Math.trunc(counts.terverifikasi || 0)),
        );
        const stageTitles = (stages.length > 0
          ? stages.slice(0, 10).map((s) => clampStr(s.judul, 'Tahapan Seleksi', 1, 160))
          : ['Seleksi Administrasi']
        );

        const configPath = 'portal_public/config';
        try {
          await setDoc(doc(db, 'portal_public', 'config'), {
            statusPendaftaran: settings.status_pendaftaran_portal,
            periodePendaftaran: clampStr(settings.periode_pendaftaran, 'Seleksi Paskibra 2026', 1, 120),
            totalPendaftar,
            totalTerverifikasi,
            stagesCount: stageTitles.length,
            stageTitles,
            updatedByUid: user.uid,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, configPath);
        }

        let syncedCount = 0;
        for (const ann of announcements.slice(0, 20)) {
          const docId = `ann_${ann.id}`;
          const annRef = doc(db, 'announcements', docId);
          const annPath = `announcements/${docId}`;
          let existingAnn;
          try {
            existingAnn = await getDoc(annRef);
          } catch (error) {
            handleFirestoreError(error, OperationType.GET, annPath);
          }

          const payloadBase = {
            judul: clampStr(ann.judul, 'Pengumuman Panitia', 1, 200),
            kategori: clampStr(ann.kategori, 'Pengumuman Resmi', 1, 80),
            ringkasan: clampStr(ann.ringkasan || ann.judul, 'Informasi resmi panitia.', 1, 350),
            isi: clampStr(ann.isi || ann.ringkasan || ann.judul, 'Informasi resmi seleksi.', 1, 4000),
            tanggalPublish: clampStr(ann.tanggal_publish, '2026-01-01', 4, 30),
            isPublished: ann.is_published === 1,
            updatedAt: serverTimestamp(),
          };

          try {
            if (!existingAnn.exists()) {
              await setDoc(annRef, {
                ...payloadBase,
                authorUid: user.uid,
                createdAt: serverTimestamp(),
              });
            } else {
              await updateDoc(annRef, payloadBase);
            }
            syncedCount += 1;
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, annPath);
          }
        }

        await loadCloudPublicPortal();
        return syncedCount;
      } finally {
        setFirebaseLoading(false);
      }
    },
    [isFirebaseAdmin, loadCloudPublicPortal],
  );

  return (
    <FirebaseContext.Provider
      value={{
        firebaseUser,
        authReady,
        isFirebaseAdmin,
        firebaseLoading,
        cloudRegistration,
        cloudPortalConfig,
        cloudAnnouncements,
        signInWithGoogle,
        signOutFirebase,
        loadCloudRegistration,
        syncParticipantToCloud,
        loadCloudPublicPortal,
        syncPortalAndAnnouncementsToCloud,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) throw new Error('useFirebase must be used inside FirebaseProvider');
  return ctx;
}
