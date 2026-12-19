# AMRIX Tech — Step 10.3: Authentication & Session Security Remediation Report

**Date:** 2026-12-20  
**Scope:** Apple Sign In `form_post` cookie handling, email verification and password reset TOCTOU races, immediate access JWT revocation, OAuth audit logging, and password/session security review.  
**Status:** **PASS** (code remediated; regression tests added in Step 10.7)

---

## 1. Issues Resolved

### 10.3.1 Apple Sign In Cross-Site `form_post` Cookie & `email_verified`
- **Root cause:** `OAUTH_STATE_COOKIE` previously used `sameSite: 'lax'` for all OAuth flows. Apple Sign In uses `response_mode=form_post`, a cross-site POST callback where modern browsers omit `SameSite=Lax` cookies, breaking state/nonce validation. Additionally, `handleAppleCallback` did not verify `claims.email_verified`.
- **Fix:**
  - Updated `AuthController.setOAuthCookie(..., crossSitePost = false)` so Apple sets `sameSite: 'none', secure: true` in production (`httpOnly: true`, `path: '/api/v1/auth/oauth'`, `maxAge: 300`), while keeping Google on `sameSite: 'lax'`.
  - Updated `clearCookie` on the Apple callback to pass matching `sameSite`/`secure`/`path`.
  - Updated `AuthService.handleAppleCallback` to require `claims.email_verified === true || claims.email_verified === 'true'`.
  - Added audit logging (`AUTH_OAUTH_GOOGLE_LOGIN`, `AUTH_OAUTH_APPLE_LOGIN`) to both OAuth callbacks.
  - Note: Apple OAuth remains optional and disabled unless `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, and `APPLE_KEY_ID` are configured.

### 10.3.2 Email Verification TOCTOU Race Condition
- **Root cause:** `verifyEmail` previously ran `findUnique` outside `$transaction` and updated `verificationToken` without a `usedAt: null` condition.
- **Fix:** Moved lookup and conditional `updateMany({ where: { id, purpose: 'EMAIL_VERIFY', usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } })` inside `$transaction`, asserting `claimed.count === 1` before activating the user.

### 10.3.3 Password Reset TOCTOU Race Condition
- **Root cause:** Same TOCTOU race in `resetPassword`.
- **Fix:** Computes `scrypt` `passwordHash` outside the DB transaction (avoiding holding DB locks during CPU hashing), then runs atomic `findUnique` + conditional `updateMany({ where: { id, purpose: 'PASSWORD_RESET', usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } })` + `claimed.count === 1` assertion + password update + `session.deleteMany` inside `$transaction`.

### 10.3.4 Immediate Access JWT Revocation
- **Root cause:** Access JWTs did not carry the backing `Session.id`, allowing already-issued JWTs to remain valid for up to 15 minutes (`AUTH_ACCESS_TTL_SECONDS=900`) after logout or session revocation.
- **Fix:**
  - `AuthService.issueSessionTokens` now embeds `sid: session.id` in the signed access JWT (zero schema changes).
  - `AuthRbacGuard` checks the active non-expired session inside the **existing** `prisma.user.findUnique` query (`sessions: { where: { id: decoded.sid, expiresAt: { gt: now } }, select: { id: true }, take: 1 }`) — **zero extra database round trips**.
  - In production (`NODE_ENV === 'production'`), tokens missing `sid` are rejected (`401 Unauthorized`).
  - `AuthController.logout` now passes `user?.sessionId` as a fallback to `AuthService.logout` so Bearer-only clients also delete their DB session row.

### 10.3.5 Audit Logging Hardening
- Updated `AuditService.log()` catch block to emit a structured `Logger.warn(...)` (action and targetType only — never sensitive metadata) instead of silently swallowing write failures.

---

## 2. Cryptographic & Account Security Review (Retained Untouched)

- Password hashing: Node `scrypt` with 16-byte random salt, 64-byte key, `timingSafeEqual` verification.
- Refresh token rotation: SHA-256 hashed at rest, atomic single-use `deleteMany` inside `$transaction`.
- Rate limiting: Global Fastify rate limit (`120/min`) + `AuthRateLimitGuard` (`12/min`, bounded 10,000-bucket map with overflow bucket).
- **Note (Operational):** Rate limiting is in-memory per process; sufficient for single-instance Railway launch, and should move to shared Redis if horizontally scaled later.

---

## 3. Files Modified

- `backend/src/modules/rbac/rbac.types.ts` (added optional `sessionId`)
- `backend/src/modules/rbac/audit.service.ts` (warning log on write error)
- `backend/src/modules/auth/auth.service.ts` (`sid`, atomic `verifyEmail`/`resetPassword`, Apple `email_verified`, OAuth audit logs, `logout` fallback)
- `backend/src/modules/auth/auth.controller.ts` (Apple `SameSite=None; Secure` cookie in prod, `logout` `sessionId`)
- `backend/src/modules/auth/auth.guard.ts` (live `sid` session revocation check in existing DB query)
