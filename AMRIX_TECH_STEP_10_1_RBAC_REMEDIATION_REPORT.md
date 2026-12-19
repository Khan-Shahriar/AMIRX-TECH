# AMRIX Tech — Step 10.1: High-Priority RBAC Remediation Report

**Date:** 2026-12-20  
**Scope:** Backend RBAC authorization, `@RequirePermissions(...)` enforcement, route authorization matrix, and privilege-escalation prevention.  
**Status:** **PASS** (code changes applied; verified via unit tests and typecheck in Step 10.7)

---

## 1. Existing RBAC Architecture Review

- **Global guard:** `AuthRbacGuard` (`backend/src/modules/auth/auth.guard.ts`) is registered globally via `APP_GUARD` in `AppModule`. It enforces default-deny authentication on all endpoints without `@Public()`.
- **Live DB hydration:** On every authenticated request (when `PrismaService` is active and `NODE_ENV === 'production'`), `AuthRbacGuard` loads the user's live `status`, `emailVerified`, `roles`, and `permissions` from the database so suspensions and role changes take effect immediately.
- **Role & Permission schema:** `Role` (9 seeded slugs), `Permission` (16 seeded keys), `RolePermission` (51 links), `UserRole` join table.
- **Gap found before Step 10.1:**
  - `@RequirePermissions(...)` existed in `rbac.decorators.ts` and was evaluated in `AuthRbacGuard`, **but was never applied to any controller route**.
  - `AdminController.updateUserRoles` checked only `roles.length === 0` rather than verifying all requested slugs exist, and had no guard against removing the last active `super-administrator`.
  - `AdminController.updateUserStatus` had no self-suspension guard or protection preventing an `administrator` from suspending a `super-administrator`.

---

## 2. Seeded Permission Keys (16 Exact Keys — No Invented Permissions)

`content:read:public`, `profile:manage:own`, `inquiries:create`, `projects:read:own`, `projects:manage:assigned`, `support:manage:tickets`, `products:manage`, `releases:manage`, `orders:manage`, `subscriptions:manage`, `cms:manage`, `users:manage`, `roles:manage`, `permissions:manage`, `finance:view`, `settings:manage`.

To prevent typos or invented keys, `PermissionKey` was added to `backend/src/modules/rbac/rbac.types.ts` and applied to `RequirePermissions(...permissions: PermissionKey[])` in `backend/src/modules/rbac/rbac.decorators.ts`.

---

## 3. Complete Route Authorization Matrix

| Controller | Method | Route (`/api/v1/...`) | Auth | `@Roles` | `@RequirePermissions` | Ownership / Extra Restriction | Status |
|---|---|---|---|---|---|---|---|
| Health | GET | `/health` | Public | — | — | None | PASS |
| Health | GET | `/health/ready` | Auth | — | — | Active verified user | PASS |
| Auth | POST | `/auth/register` | Public | — | — | `AuthRateLimitGuard` (12/min) | PASS |
| Auth | POST | `/auth/login` | Public | — | — | `AuthRateLimitGuard` (12/min) | PASS |
| Auth | POST | `/auth/refresh` | Public | — | — | `AuthRateLimitGuard` + single-use DB rotation | PASS |
| Auth | POST | `/auth/logout` | Auth | — | — | Session revoked & cookies cleared | PASS |
| Auth | GET | `/auth/me` | Auth | — | — | Own identity only | PASS |
| Auth | PATCH | `/auth/profile` | Auth | — | `profile:manage:own` | Scoped to `user.id` | PASS |
| Auth | GET | `/auth/sessions` | Auth | — | `profile:manage:own` | Scoped to `user.id` | PASS |
| Auth | DELETE | `/auth/sessions/:id` | Auth | — | `profile:manage:own` | Scoped to `{ id, userId: user.id }` | PASS |
| Auth | POST | `/auth/verify-email` | Public | — | — | `AuthRateLimitGuard` + atomic single-use token | PASS |
| Auth | POST | `/auth/forgot-password` | Public | — | — | `AuthRateLimitGuard` + non-enumerating response | PASS |
| Auth | POST | `/auth/reset-password` | Public | — | — | `AuthRateLimitGuard` + atomic single-use token | PASS |
| Auth | GET | `/auth/providers` | Public | — | — | Returns booleans only | PASS |
| Auth | GET | `/auth/oauth/google` | Public | — | — | CSRF state cookie | PASS |
| Auth | GET | `/auth/oauth/google/callback` | Public | — | — | State verified + `verified_email` required | PASS |
| Auth | GET | `/auth/oauth/apple` | Public | — | — | CSRF state + nonce cookie | PASS |
| Auth | POST | `/auth/oauth/apple/callback` | Public | — | — | RS256 JWKS + state + nonce + `email_verified` | PASS |
| Admin | GET | `/admin/overview` | Auth | `administrator`, `super-administrator` | `users:manage` | Staff/Admin only | PASS |
| Admin | GET | `/admin/users` | Auth | `administrator`, `super-administrator` | `users:manage` | Paginated (max 100) | PASS |
| Admin | PATCH | `/admin/users/:id/status` | Auth | `administrator`, `super-administrator` | `users:manage` | No self-suspend; admin cannot touch super-admin | PASS |
| Admin | PATCH | `/admin/users/:id/roles` | Auth | `super-administrator` | `roles:manage` | All slugs validated; cannot remove last super-admin | PASS |
| Admin | GET | `/admin/audit-logs` | Auth | `super-administrator` | `settings:manage` | Paginated (max 100) | PASS |
| Admin | PATCH | `/admin/settings/:key` | Auth | `super-administrator` | `settings:manage` | Super-admin only | PASS |
| CMS | GET | `/cms/divisions` | Public | — | — | Public catalog | PASS |
| CMS | GET | `/cms/services` | Public | — | — | Published only | PASS |
| CMS | GET | `/cms/products` | Public | — | — | Published only | PASS |
| CMS | GET | `/cms/articles` | Public | — | — | Published only | PASS |
| CMS | GET | `/cms/faqs` | Public | — | — | Published only | PASS |
| CMS | POST | `/cms/articles` | Auth | `content-manager`, `administrator` | `cms:manage` | Audited | PASS |
| CMS | PATCH | `/cms/articles/:id/publish` | Auth | `content-manager`, `administrator` | `cms:manage` | Audited | PASS |
| CMS | POST | `/cms/products` | Auth | `administrator` | `products:manage` | Audited | PASS |
| Commerce | GET | `/commerce/orders/mine` | Auth | — | — | Scoped to `customerId: user.id` | PASS |
| Commerce | GET | `/commerce/subscriptions/mine` | Auth | — | — | Scoped to `customerId: user.id` | PASS |
| Commerce | POST | `/commerce/orders` | Auth | — | — | Created for `user.id` | PASS |
| Commerce | POST | `/commerce/payments/webhook` | Public | — | — | Raw-body HMAC-SHA256 + ±300s replay window | PASS |
| Commerce | GET | `/commerce/orders` | Auth | `administrator` | `orders:manage` | Admin/Super-admin only | PASS |
| Inquiries | POST | `/inquiries` | Public | — | — | Associates `user?.id` if logged in | PASS |
| Inquiries | GET | `/inquiries/mine` | Auth | — | — | Scoped to `userId: user.id` | PASS |
| Inquiries | GET | `/inquiries` | Auth | `project-manager`, `administrator` | `projects:manage:assigned` | Staff/Admin only | PASS |
| Inquiries | POST | `/inquiries/:id/quotations` | Auth | `project-manager`, `administrator` | `projects:manage:assigned` | Audited | PASS |
| Inquiries | POST | `/inquiries/quotations/:quotationId/accept` | Auth | — | — | Owner `inquiry.userId === user.id` + `SENT` atomic guard | PASS |
| Licensing | GET | `/licenses/mine` | Auth | — | — | Scoped to `customerId: user.id` | PASS |
| Licensing | POST | `/licenses/activate` | Auth | — | — | Owner check + status + `expiresAt` | PASS |
| Licensing | GET | `/licenses/downloads/:releaseId/url` | Auth | — | — | Active non-expired license owned by `user.id` | PASS |
| Licensing | POST | `/licenses/releases` | Auth | `administrator` | `releases:manage` | Audited | PASS |
| Licensing | PATCH | `/licenses/releases/:id/revoke` | Auth | `administrator` | `releases:manage` | Audited | PASS |
| Projects | GET | `/projects/mine` | Auth | — | `projects:read:own` | Scoped to `customerId: user.id` | PASS |
| Projects | GET | `/projects/:id` | Auth | — | — | Admin OR owner OR assigned PM | PASS |
| Projects | GET | `/projects` | Auth | `project-manager`, `administrator` | `projects:manage:assigned` | PM sees assigned only | PASS |
| Projects | PATCH | `/projects/:id` | Auth | `project-manager`, `administrator` | `projects:manage:assigned` | Assigned PM or Admin | PASS |
| Projects | POST | `/projects/:id/updates` | Auth | `project-manager`, `administrator` | `projects:manage:assigned` | Assigned PM or Admin | PASS |
| Support | GET | `/support/tickets/mine` | Auth | — | — | Scoped to `customerId: user.id` | PASS |
| Support | POST | `/support/tickets` | Auth | — | — | Created for `user.id` | PASS |
| Support | POST | `/support/tickets/:id/messages` | Auth | — | — | Owner OR support-staff/admin/super-admin | PASS |
| Support | GET | `/support/tickets` | Auth | `support-staff`, `administrator` | `support:manage:tickets` | Support/Admin only | PASS |
| Support | PATCH | `/support/tickets/:id/status` | Auth | `support-staff`, `administrator` | `support:manage:tickets` | Support/Admin only | PASS |
| Notifications | GET | `/notifications` | Auth | — | — | Scoped to `userId: user.id` (max 50) | PASS |
| Notifications | PATCH | `/notifications/:id/read` | Auth | — | — | Scoped to `{ id, userId: user.id }` | PASS |

---

## 4. Privilege Escalation Protections Added

- `PATCH /api/v1/admin/users/:id/status`:
  - Rejects self-suspension (`400 Bad Request`).
  - Returns `404` if target user does not exist.
  - Prevents `administrator` from suspending/reactivating a `super-administrator` (`403 Forbidden`).
- `PATCH /api/v1/admin/users/:id/roles`:
  - Deduplicates `roleSlugs` and rejects empty arrays (`400`).
  - Verifies target user exists (`404`).
  - Verifies **all** requested `roleSlugs` exist (`400`), preventing partial silent drops.
  - Prevents removing the **last active** `super-administrator` (`400`).

---

## 5. Files Modified

- `backend/src/modules/rbac/rbac.types.ts`
- `backend/src/modules/rbac/rbac.decorators.ts`
- `backend/src/modules/auth/auth.controller.ts`
- `backend/src/modules/admin/admin.controller.ts`
- `backend/src/modules/cms/cms.controller.ts`
- `backend/src/modules/commerce/commerce.controller.ts`
- `backend/src/modules/inquiries/inquiries.controller.ts`
- `backend/src/modules/licensing/licensing.controller.ts`
- `backend/src/modules/projects/projects.controller.ts`
- `backend/src/modules/support/support.controller.ts`
