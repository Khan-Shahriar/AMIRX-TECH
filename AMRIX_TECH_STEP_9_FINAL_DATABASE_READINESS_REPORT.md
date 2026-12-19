# AMRIX Tech — Step 9 Final Database Readiness Report (Steps 9.7, 9.8 & 9.9)

**Report Date:** 2026-12-19  
**Project:** AMRIX Tech Platform  
**Repository / Branch:** `main...origin/main` (pre-existing untracked `backend/evm.env.txt` preserved and **not** inspected)  
**Database:** TiDB Cloud Starter (`amrixtech`, `aws.tidbcloud.com:4000`, `8.0.11-TiDB-v8.5.3-serverless`)  
**ORM / Runtime:** Prisma `6.19.3` / NestJS `11` + Fastify `5`  
**Execution Mode:** Read-only audit, static code review, and non-destructive verification  
**Budget Constraint:** Strict `$0` (no paid services, upgrades, or billing changes)

---

## 1. Executive Summary & Production Readiness Decision

> **Final Production Readiness Decision: `READY WITH CONDITIONS`**

No **CRITICAL** database exposure, destructive runtime SQL, authentication bypass, or privilege escalation vulnerabilities were found in the audited codebase or live TiDB runtime account (`amrix_runtime`).  
However, unrestricted production launch is **not yet ready** until the **HIGH/MEDIUM** code items (most notably missing division-level access control, unused granular `@RequirePermissions`, Apple Sign In `SameSite=Lax` cross-site `form_post` cookie mismatch, and `verifyEmail`/`resetPassword` token race condition) and **manual TiDB Cloud Console checks** (MFA, `$0` spending limit, daily snapshot confirmation, and initial `super-administrator` bootstrap) are resolved.

### Finding Counts Summary (Steps 9.7–9.9)

| Status | Count | Scope |
|---|---:|---|
| **PASS** | 12 | Verified with direct source code, unit test, or live read-only DB evidence |
| **WARNING** | 10 | Functional with gaps, operational limits, or code-level risks requiring follow-up |
| **FAIL** | 0 | No critical/blocking failures in live DB security, TLS, least-privilege, or runtime CRUD |
| **NOT VERIFIED** | 6 | Historical Steps 9.1–9.4 original reports unavailable; TiDB Cloud Console settings inaccessible |

---

## 2. Database Architecture

- **Database Engine:** TiDB Cloud Starter (MySQL-compatible serverless, `8.0.11-TiDB-v8.5.3-serverless`)
- **Database Name:** `amrixtech` (37 tables confirmed via `information_schema.tables`)
- **Runtime Account:** Dedicated non-root `<PREFIX>.amrix_runtime@%`
- **Verified Grants (live `SHOW GRANTS`):**
  - `GRANT USAGE ON *.* TO '<PREFIX>.amrix_runtime'@'%'` (`IS_GRANTABLE = NO`)
  - `GRANT SELECT,INSERT,UPDATE,DELETE ON amrixtech.* TO '<PREFIX>.amrix_runtime'@'%'`
- **Transport Security:** `require_secure_transport = ON`, `sslaccept=strict` enforced in both `backend/.env` and `backend/src/config/env.ts`; TLS 1.0/1.1 rejected at gateway; TLS 1.2/1.3 accepted; Let's Encrypt wildcard cert valid `Dec 12 2026` – `Mar 12 2027`.
- **Pooling Config (`backend/.env`):** `connection_limit=10`, `pool_timeout=15`, `connect_timeout=15`.
- **Prisma Integration:** Single global `@Global() PrismaModule` exporting singleton `PrismaService extends PrismaClient` with `onModuleInit()` (`$connect()`), `onModuleDestroy()` (`$disconnect()`), and `app.enableShutdownHooks()` in `backend/src/main.ts`.

---

## 3. Steps 9.1–9.9 Consolidated Status Matrix

| Step | Task | Status | Evidence Basis |
|---|---|---|---|
| 9.1 | Connectivity & migration status | **NOT VERIFIED** | Original 9.1 execution report not present in repo/session. Live connectivity *was* re-verified in 9.5B/9.6/9.7; migration table history not directly inspected by `amrix_runtime` (least privilege). |
| 9.2 | Schema integrity | **NOT VERIFIED** | Original 9.2 report not present in repo/session. Live table count (`37`) and `MediaAsset` schema match verified in 9.5B/9.6. |
| 9.3 | Data integrity | **NOT VERIFIED** | Original 9.3 report not present in repo/session. Live row counts re-verified in 9.8 (`Permission: 16`, `Role: 9`, `RolePermission: 51`, `Division: 5`, `User: 0`, `ActiveSuperAdmins: 0`). |
| 9.4 | Security/configuration audit | **NOT VERIFIED** | Original 9.4 report not present in repo/session. Superseded by verified Step 9.5B live read-only audit. |
| 9.5B | TiDB security configuration verification | **PASS / WARNING** | Verified TLS 1.2/1.3 & least-privilege (**PASS**); Console MFA, backups, RU usage & `$0` spending limit (**WARNING / NOT VERIFIED**). |
| 9.6 | Isolated runtime CRUD testing | **PASS** | Verified `INSERT`, `SELECT`, `UPDATE`, `DELETE` on `MediaAsset` inside rolled-back Prisma interactive transaction; post-rollback verified `null` (`0` → `0` rows). |
| 9.7 | Backend database integration audit | **PASS (with WARNINGs)** | All 27 backend files audited; `tsc --noEmit` passed; 23/23 backend unit tests passed; zero runtime DDL; minor/medium reliability gaps noted below. |
| 9.8 | Authentication & RBAC integration audit | **WARNING** | Strong core auth/session/crypto/ownership design; **HIGH/MEDIUM** gaps: no division-level RBAC, `@RequirePermissions` unused on routes, Apple `SameSite=Lax` cookie mismatch, token verification TOCTOU race, 15m JWT window post-logout. |
| 9.9 | Final database readiness assessment | **READY WITH CONDITIONS** | Consolidated report generated from verified evidence only. |

---

## 4. Step 9.7 — Backend Database Integration Audit

### 4.1 Architecture & Prisma Integration — **PASS**
- **Single PrismaClient instance:** `@Global() PrismaModule` (`backend/src/prisma/prisma.module.ts`) exports a single `PrismaService`. No duplicate `new PrismaClient()` calls found in `backend/src`.
- **Lifecycle & shutdown:** `app.enableShutdownHooks()` is enabled in `backend/src/main.ts` (line 52). `PrismaService.onModuleDestroy()` calls `$disconnect()`.
- **Raw SQL & DDL scan:** Across all 27 files in `backend/src`, the **only** raw SQL query is `health.controller.ts:24`: ``await this.prisma.$queryRaw`SELECT 1`;``. Zero runtime DDL, zero `$executeRaw`, zero SQL string concatenation/injection vectors.
- **Static analysis & unit tests:**
  - `npm.cmd --prefix backend run typecheck` (`tsc --noEmit`): **PASS** (exit 0)
  - `npm.cmd --prefix backend test` (`tsx --test test/*.test.ts`): **PASS** (23/23 passed, 0 failed, 0 skipped)

### 4.2 Schema-to-Code Consistency — **PASS (with WARNING)**
- All models, fields, relations, and enums referenced by controllers/services match `backend/prisma/schema.prisma`.
- **WARNING (Validation):** Several DTOs (`CreateArticleDto`, `UpdateProjectDto`, `CreateTicketDto`, `UpdateTicketStatusDto`, `SandboxWebhookDto`) validate enum fields with `@IsString()` instead of `@IsEnum(...)`, allowing invalid strings past `ValidationPipe` to fail at Prisma/DB time.
- **WARNING (Error Handling):** `GlobalHttpExceptionFilter` (`backend/src/common/filters/http-exception.filter.ts`) does not map `PrismaClientKnownRequestError` (`P2002` unique violation, `P2025` not found, `P2003` FK violation) to `409`/`404`/`400`. Unhandled Prisma errors return `500 INTERNAL_ERROR` (safe — no client secret/stack leakage — but suboptimal HTTP semantics).
- **WARNING (Health Check):** `GET /api/v1/health/ready` returns HTTP `200` with `{ status: "degraded", database: "unavailable" }` instead of HTTP `503` when DB connectivity fails.

### 4.3 Database CRUD Integration Matrix

| Domain / Area | Model(s) | Status | Notes |
|---|---|---|---|
| User management | `User`, `UserProfile` | Implemented (not live-write verified) | `register`, `updateProfile`, `admin/users`, `admin/users/:id/status` |
| Role & permission mgmt | `Role`, `Permission`, `RolePermission`, `UserRole` | Implemented (read counts verified) | `admin/users/:id/roles` updates `UserRole` and revokes `Session`s in a tx |
| Division management | `Division` | Read-only implemented | Public `GET /cms/divisions`; no admin CRUD or user-division scoping |
| CMS (articles/FAQs/services) | `Article`, `Faq`, `Service` | Implemented (not live-write verified) | Public `GET` endpoints; admin create/publish `Article` |
| Inquiry & quotation | `Inquiry`, `Quotation` | Implemented (WARNING) | `acceptQuotation` does **not** check existing `quotation.status` (replay creates duplicate `Project`) |
| Project management | `Project`, `ProjectMilestone`, `ProjectUpdate`, `ProjectDocument` | Implemented (not live-write verified) | Ownership & PM assignment checks enforced |
| Product management | `Product`, `SubscriptionPlan` | Implemented (not live-write verified) | Public list + admin `POST /cms/products` |
| Commerce / orders / payments / invoices | `Order`, `OrderItem`, `Payment`, `Invoice` | Implemented (WARNING) | Sandbox HMAC webhook is well-protected & idempotent (`P2002` check); duplicate `productId` in `createSandboxOrder` fails length check |
| Licensing & downloads | `License`, `LicenseActivation`, `SoftwareRelease` | Implemented (WARNING) | `getSignedDownloadUrl` checks `status: 'ACTIVE'` but omits `expiresAt` expiration check |
| Support tickets | `SupportTicket`, `TicketMessage` | Implemented (not live-write verified) | Ownership + staff check enforced |
| Notifications | `Notification` | Implemented (not live-write verified) | `listOwn` (`take: 50`) + scoped `updateMany` `markRead` |
| Audit logs | `AuditLog` | Implemented (WARNING) | Swallows transient DB errors silently (`AuditService.log`) — no warning logged |
| System settings | `SystemSetting` | Implemented (not live-write verified) | Super-admin `PATCH /admin/settings/:key` |
| MediaAsset & file metadata | `MediaAsset` | **Schema & CRUD verified (Step 9.6)** | **No backend API controller references `MediaAsset` yet** |

### 4.4 Performance & Reliability Concerns
- **Unbounded `findMany()` queries:** `CmsController`, `InquiriesController`, `ProjectsController`, `CommerceController`, `LicensingController`, and `SupportController` do not enforce `take`/`skip` pagination (only `AdminController` and `NotificationsController` cap with `take: 100`/`50`).
- **Connection startup:** `PrismaService.onModuleInit()` catches connection errors silently to let `/health` stay up locally; good for resilience, though production startup alerts should monitor `/health/ready`.

---

## 5. Step 9.8 — Authentication & RBAC Integration Audit

### 5.1 Live Read-Only Database State (Verified 2026-12-19)

| Entity | Historical Baseline | Live Verified Count | Match |
|---|---:|---:|---|
| `Permission` | 16 | **16** | Exact |
| `Role` | 9 | **9** | Exact |
| `RolePermission` | 51 | **51** | Exact |
| `Division` | 5 | **5** | Exact |
| `User` | 0 | **0** | Exact |
| `UserRole` | 0 | **0** | Exact |
| `ActiveSuperAdmins` | 0 | **0** | Exact |
| `Session`, `VerificationToken`, `MediaAsset`, `SystemSetting`, `Article`, `Faq`, `Service`, `Product`, `Inquiry`, `Project`, `Order`, `SupportTicket`, `AuditLog` | — | **0** | Empty baseline |

- **Verified role slugs:** `administrator`, `content-manager`, `customer`, `developer`, `finance-manager`, `guest`, `project-manager`, `super-administrator`, `support-staff`.
- **Verified division slugs:** `web-mobile`, `personal-software`, `automation`, `smart-home`, `ai-intelligent`.

### 5.2 Authentication Implementation Matrix

| Capability | Status | Evidence & Notes |
|---|---|---|
| Email registration | **PASS** (code) | `scrypt` 64-byte hash + 16-byte random salt; transactional user/profile/role/token creation |
| Email verification | **WARNING** (code) | SHA-256 hashed 24h token; TOCTOU race (`findUnique` outside tx without `usedAt: null` guard in `update`) |
| Login | **PASS** (code) | Timing-safe `scrypt` verification; requires `emailVerified`; checks `SUSPENDED` status; rate limited |
| Logout | **WARNING** (code) | Deletes `Session` row & clears cookies; already-issued access JWT remains valid up to 15m TTL |
| Password recovery / reset | **WARNING** (code) | Non-enumerating forgot-password response; reset revokes all sessions; same TOCTOU race on `verificationToken` update |
| Refresh token rotation | **PASS** (code + unit test) | Atomic single-use conditional `deleteMany` inside `$transaction` prevents replay |
| Access JWT | **PASS** (code) | 15m TTL (`AUTH_ACCESS_TTL_SECONDS=900`); live DB user status/roles hydrated in `AuthRbacGuard` |
| Cookie & CORS security | **PASS** (code) | `httpOnly: true`, `sameSite: 'lax'`, `secure: isProd`; scoped refresh cookie path `/api/v1/auth`; explicit CORS origins (no `*` in prod) |
| Rate limiting | **WARNING** (code) | Global Fastify rate limit (120/min) + `AuthRateLimitGuard` (12/min, bounded 10k buckets); **in-memory per-process only** |
| Google OAuth | **WARNING** (code) | Full code path implemented (state CSRF cookie, verified email check, no unsafe auto-linking); missing `AuditService.log()`; not live-tested |
| Apple Sign In | **WARNING** (code) | RS256 JWKS + nonce + state verification implemented; **`OAUTH_STATE_COOKIE` uses `sameSite: 'lax'` which breaks cross-site `form_post` callbacks in real browsers**; does not verify `email_verified` claim; missing `AuditService.log()` |

### 5.3 RBAC & Authorization Audit

- **Global Guard (`APP_GUARD`):** `AuthRbacGuard` is registered globally in `AppModule`, enforcing **default-deny authentication** on every route without `@Public()`.
- **Ownership & IDOR checks:** Verified across `ProjectsController` (customer ownership & PM `managerId`), `InquiriesController` (`acceptQuotation` owner check), `SupportController` (owner or staff check), `LicensingController` (license owner check), and `NotificationsController` (`userId` scoped `where`).
- **Role checks:** `@Roles(...)` properly gates admin/staff/CM/PM routes, with `super-administrator` bypass.
- **Permission gaps found:**
  - **HIGH:** **Division-level access control is NOT implemented** (no `UserDivision` table or `divisionId` scoping in guard/controllers).
  - **HIGH:** **`@RequirePermissions(...)` is never applied** to any controller route — `RolePermission` entries (51 links) are hydrated into `req.user.permissions`, but authorization only evaluates `@Roles(...)`.
- **Negative testing evidence (unit tests — mocked Prisma, zero live writes):**
  - `23/23` unit tests passed, covering unauthenticated rejection, invalid/expired token handling, active DB status hydration, role/permission enforcement in `AuthRbacGuard`, ownership/IDOR checks on Projects/Inquiries/Support/Licensing, refresh-token replay rejection, raw-body HMAC webhook verification, Apple JWKS forgery rejection, rate-limit normalization/overflow, and production env validation.
  - **NOT EXECUTED against live production DB** (zero users exist, and global safety rules forbid creating test users in production).

---

## 6. Risk Classification & Prioritized Recommended Fixes

### CRITICAL
- **None identified** in the audited backend code, live TiDB TLS config, or `amrix_runtime` grants.

### HIGH
1. **Unused granular permissions (`@RequirePermissions`):** Apply `@RequirePermissions(...)` decorators to protected endpoints so the 16 permissions / 51 `RolePermission` links are actively enforced by the backend instead of relying solely on role slugs.
2. **Missing division-level access control:** If staff/managers must be restricted to specific AMRIX divisions, introduce a `UserDivision` relation (separate approved migration) and enforce division scoping in `ProjectsController`, `InquiriesController`, and `CmsController`.
3. **Zero active `super-administrator` accounts:** Bootstrap the initial Owner account once via approved `INITIAL_ADMIN_*` seed procedure and immediately unset those env vars afterward (per `docs/production/SECRET_MANAGEMENT.md`).

### MEDIUM
4. **Apple Sign In `form_post` cookie (`auth.controller.ts:160`):** Change `OAUTH_STATE_COOKIE` to `sameSite: 'none', secure: true` in production (so cross-site POST from Apple sends state/nonce cookies), and check `claims.email_verified` in `handleAppleCallback`.
5. **TOCTOU race in `verifyEmail` & `resetPassword` (`auth.service.ts:295,350`):** Use conditional `updateMany({ where: { id: record.id, usedAt: null }, data: { usedAt: new Date() } })` and assert `count === 1` inside `$transaction`.
6. **Quotation acceptance replay (`inquiries.controller.ts:124`):** Assert `quotation.status === 'SENT'` and update conditionally inside `$transaction` to prevent duplicate `Project` creation.
7. **License expiration check on downloads (`licensing.controller.ts:123`):** Add `OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }]` to `getSignedDownloadUrl`.
8. **Access JWT revocation window (15 min):** Optionally store/validate session ID (`jti` / `sid`) against `Session` in `AuthRbacGuard` if immediate logout/session-revoke invalidation of access JWTs is required.
9. **Audit logging on OAuth logins:** Call `this.audit.log(...)` in `handleGoogleCallback` and `handleAppleCallback`, and log a server warning in `AuditService.log()` catch block.
10. **Manual TiDB Cloud Console checks (from Step 9.5B):** Confirm MFA enabled on console accounts, confirm `$0` spending limit, verify latest daily automated snapshot (note 1-day retention / no PITR on free tier), and check physical storage + monthly RU consumption.

### LOW
11. **DTO enum validation:** Replace `@IsString()` with `@IsEnum(...)` on status/priority DTO fields.
12. **Prisma error mapping:** Map `P2002`, `P2025`, and `P2003` in `GlobalHttpExceptionFilter` to `409`/`404`/`400`.
13. **Pagination:** Add `take`/`skip` pagination to unbounded `findMany()` endpoints.
14. **Self-demotion guard (`admin.controller.ts:98`):** Verify all `roleSlugs` exist and prevent removing the last `super-administrator`.
15. **Health readiness status code:** Return HTTP `503` when `database !== 'connected'` in `GET /api/v1/health/ready`.
16. **Duplicate `productId` handling (`commerce.controller.ts:86`):** Deduplicate or aggregate quantities per `productId` before comparing `products.length`.

---

## 7. Explicit Conditions Required Before Unrestricted Production Launch

1. Complete **TiDB Cloud Console** manual verification (MFA enabled, `$0` spending limit confirmed, backup snapshot verified, RU/storage checked).
2. Fix **HIGH** and **Apple/TOCTOU/replay/expiry MEDIUM** items (#1, #4, #5, #6, #7 above) or formally accept interim risk (e.g., if Apple OAuth and division scoping are deferred).
3. Bootstrap and verify the single initial `super-administrator` account via approved one-time run, then unset `INITIAL_ADMIN_*`.
4. Confirm production deployment env vars (`NODE_ENV=production`, strong `AUTH_JWT_SECRET`, `DOWNLOAD_SIGNING_SECRET`, `PAYMENT_WEBHOOK_SECRET`, `EMAIL_API_KEY`, `sslaccept=strict`).

---

## 8. Items Not Tested & Reasons

- **TiDB Cloud Console settings (MFA, org password policy, `$0` spending limit, snapshot history, physical storage, monthly RUs):** No `ticloud` CLI, Console login, or management API key available.
- **Historical Steps 9.1–9.4 original reports:** Original artifacts not present in repository/session (marked `NOT VERIFIED` rather than assumed).
- **Live migration history table (`_prisma_migrations`):** Deliberately not accessed under least-privilege `amrix_runtime` audit scope.
- **Live authenticated/negative HTTP tests against production API:** Zero user accounts exist (`User: 0`), and safety rules prohibit creating users or mutating production records.
- **Live Google/Apple OAuth & Resend email delivery:** Require live external provider credentials and browser callbacks.

---

## 9. Confirmation of Safety Compliance

- **No** database records, schema, migrations, seeds, accounts, or privileges were modified.
- **No** production credentials, `.env` files, `DATABASE_URL`, Railway, Vercel, GitHub, DNS, or TiDB billing settings were changed.
- `backend/evm.env.txt` was preserved untouched and was **not** inspected or exposed.
- **No** secrets, passwords, tokens, connection strings, or cluster prefixes are displayed in this report.
- **No** code fixes were applied; all recommendations await explicit user approval.
- **No** commits or pushes were performed.
