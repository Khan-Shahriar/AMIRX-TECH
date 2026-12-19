# AMRIX Tech — Step 10.5: Initial Super-Administrator Bootstrap Report

**Date:** 2026-12-20  
**Scope:** Hardening the one-time initial `super-administrator` bootstrap mechanism and documenting the approved production execution & secret cleanup procedure.  
**Status:** **PASS (Mechanism Hardened & Ready; NOT Executed Against Production)**

> [!IMPORTANT]
> No production administrator account was created, no live database writes were performed, and no credentials were printed or logged.

---

## 1. Gaps Identified in Previous `backend/prisma/seed.ts`

1. Did **not** check whether an active `super-administrator` already existed before running.
2. Used `prisma.user.upsert({ update: { emailVerified: true, status: 'ACTIVE' } })`, which could silently reactivate a suspended user or promote an existing customer account sharing `INITIAL_ADMIN_EMAIL`.
3. Silently skipped when only one of `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` was set or when password length `< 12`.
4. Did not verify password complexity or that the `super-administrator` role possessed required core permissions.
5. Did not execute account creation, role assignment, and audit logging atomically in a single `$transaction`.

---

## 2. Hardened Bootstrap Implementation

Extracted into `backend/src/modules/auth/bootstrap-super-admin.ts` (CLI/seed-only — **no HTTP endpoint**) and invoked by `backend/prisma/seed.ts`.

Enforced guarantees:
1. **No-op when unconfigured:** Returns `{ created: false, reason: 'not_configured' }` if neither `INITIAL_ADMIN_EMAIL` nor `INITIAL_ADMIN_PASSWORD` is set.
2. **Fail-fast validation:** Rejects partial config (only email or only password), invalid email format, and weak passwords (`< 12` chars or missing uppercase/lowercase/digit/symbol).
3. **One-time guard:** Inside `prisma.$transaction`, counts active verified `super-administrator` users. If `> 0`, skips immediately (`{ created: false, reason: 'already_exists' }`).
4. **Role & permission verification:** Confirms `super-administrator` role exists and holds `users:manage`, `roles:manage`, `permissions:manage`, and `settings:manage`.
5. **No silent promotion:** Rejects if any `User` with `INITIAL_ADMIN_EMAIL` already exists.
6. **Secure hashing:** Uses existing `hashPassword()` (`scrypt`, 16-byte random salt, 64-byte key).
7. **Atomic creation & audit:** Creates `User`, `UserProfile`, `AuthAccount` (`EMAIL`), `UserRole` (`super-administrator`), and `AuditLog` (`BOOTSTRAP_SUPER_ADMIN`) in one transaction.
8. **Zero credential exposure:** Never logs email, password, hash, or connection strings.

---

## 3. Approved Production Execution Procedure (Manual — Requires Owner Approval)

1. Confirm TiDB Cloud snapshot/backup exists before first write.
2. Temporarily supply `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` (strong unique password from password manager), and optional `INITIAL_ADMIN_NAME` in a **one-off private shell session** (do **not** commit to Git or store permanently in Railway/Vercel env vars).
3. Run once using the appropriate authorized account (with write access to `User`, `UserProfile`, `AuthAccount`, `UserRole`, `AuditLog`):
   ```bash
   npm --prefix backend run prisma:seed
   ```
4. Immediately verify output shows:
   `Initial super-administrator account created. Remove INITIAL_ADMIN_* env vars immediately.`
5. **Secret cleanup (mandatory immediately after step 3):**
   - Unset `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, and `INITIAL_ADMIN_NAME` from the shell/hosting environment.
   - Verify no `INITIAL_ADMIN_*` variables remain in Railway, Vercel, or local `.env` files.
   - Clear shell history if passed inline (prefer interactive prompt / secret manager injection).
6. Sign in at the production frontend as the new super-administrator and verify `/api/v1/auth/me` and `/api/v1/admin/overview` work as expected.

---

## 4. Files Created / Modified

- `backend/src/modules/auth/bootstrap-super-admin.ts` (new)
- `backend/prisma/seed.ts` (updated to use `bootstrapInitialSuperAdmin`)
