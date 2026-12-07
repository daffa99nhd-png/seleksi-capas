# Security Specification — Paskibra Kecamatan Gunung Sindur Firestore Rules

## 1. Data Invariants
1. **No Self-Assigned Admin Privileges**: A non-admin user creating `/users/{userId}` can ONLY set `role: 'participant'`, never `'admin'`. Only bootstrapped or existing admins can hold `/admins/{uid}`.
2. **Email Spoofing Guard**: Bootstrapped admin email checks (`daffa99nhd@gmail.com`) MUST verify `request.auth.token.email_verified == true`.
3. **Immutable Ownership & Creation Timestamps**: `uid`, `ownerUid`, `authorUid`, and `createdAt` cannot change on update; `createdAt == request.time` on create and `updatedAt == request.time` on update.
4. **PII Isolation**: Participant email, WhatsApp number, and village reside in `/registrations/{userId}/private/{docId}`, readable and writable ONLY by the owning UID (matching parent `registrations/{userId}.data.ownerUid`) or an admin.
5. **Terminal/Admin State Guard**: Non-admin participants cannot elevate `statusVerifikasiBerkas` (`MENUNGGU` -> `TERVERIFIKASI`) or `statusAkhir` (`MENUNGGU_HASIL` -> `LOLOS`) on `/registrations/{userId}`.
6. **Strict Key & Size Enforcement**: Every `create` checks `keys().hasAll(...) && keys().hasOnly(...)`; every `update` uses `affectedKeys().hasOnly(...)` inside an action block wrapped by `isValid[Entity](incoming())`; every string enforces `.size()` bounds; every document ID enforces `isValidId()`.

## 2. "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Role Escalation**: Unprivileged user writes `/users/{uid}` with `{ uid, displayName: "Hacker", role: "admin", createdAt: serverTimestamp(), updatedAt: serverTimestamp() }`.
2. **Ghost Field Shadow Injection**: Participant creates `/registrations/{uid}` with valid fields plus `"isVerified": true`.
3. **Spoofed Admin Email (Unverified)**: Attacker with `email: "daffa99nhd@gmail.com"` and `email_verified: false` writes `/portal_public/config`.
4. **Admin Self-Registration**: Non-admin attempts `create` on `/admins/{uid}`.
5. **Status Tampering by Participant**: Participant updates `/registrations/{uid}` changing `statusAkhir` to `"LOLOS"` or `statusVerifikasiBerkas` to `"TERVERIFIKASI"`.
6. **Cross-User PII Snooping**: Authenticated user B attempts `get` on `/registrations/{userA}/private/contact`.
7. **Unbound Collection List Scraping**: Non-admin runs `list` on `/registrations` or `/users`.
8. **ID Poisoning**: Client writes `/announcements/<1500-char-junk>` or ID with `/` or invalid characters.
9. **Denial-of-Wallet Payload Bloat**: Participant sets `namaSekolah` to a 50KB string or `stageTitles` to an unbounded 500-element array.
10. **Timestamp Forgery**: Client creates `/registrations/{uid}` with `createdAt` set to `"2020-01-01T00:00:00Z"` instead of `request.time`.
11. **Owner Reassignment**: Participant updates `/registrations/{uid}` attempting to change `ownerUid` to another user's UID.
12. **Draft Announcement Leak**: Unauthenticated user or non-admin attempts `get` or `list` on `/announcements/{id}` where `isPublished == false`.
