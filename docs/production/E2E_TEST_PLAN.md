# AMRIX Tech — Safe Production-Like E2E Test Plan (G12)

## A. Local Mocked Tests (Verified Now)
- Frontend (`npm test`): **18/18 PASS** (CMS contracts, `useCmsResource` fallback/abort/stale protection, `cmsHelpers`, `adminRbac`, `portalApi`/`adminApi` DTOs, `REQUEST_TIMEOUT`).
- Backend (`cd backend && npm test`): **23/23 PASS** (`scrypt`, Apple `form_post` + JWKS, Google OAuth state/`email_verified`, atomic refresh rotation, production env validation, `trustProxy`, `AuthRateLimitGuard`, RBAC/PM ownership, raw-byte HMAC + `P2002` webhook deduplication).

## B. Local Integration Tests (Backend Boot Verified)
- `node backend/dist/src/main.js` boots cleanly and serves `/api/v1/health` (`200`), `/api/v1/auth/providers` (`200`), and `401` on protected routes.
- Live TiDB integration tests require network access to `gateway01.ap-southeast-1.prod.aws.tidbcloud.com:4000`.

## C. Live Staging Tests (Requires Configured Backend + Separate DB Write Approval)
Use dedicated synthetic test accounts only (never real customer data, emails, or live payments):
1. Public CMS pages (`/`, `/divisions`, `/services`, `/products`, `/insights`, `/insights/:slug`, `/faqs`) + empty-state verification.
2. Registration → Resend test verification email → Login → `/auth/me` reload → `/auth/refresh` → Logout.
3. Google & Apple OAuth login + cancellation (`?error=access_denied`).
4. Customer Portal: inquiry submission, quotation accept, project/milestone view, license activation & signed download token, support ticket create/reply, notification mark-read, profile edit, session revocation.
5. Admin Dashboard: verify `support-staff`, `project-manager`, `content-manager`, `administrator`, and `super-administrator` each see only authorized tabs and backend returns `403` on unauthorized direct API calls.
6. Rate limiting (`429` after 12 auth requests/min) and sandbox webhook HMAC verification.

## D. Production Smoke Tests (Post-Launch Only, With Explicit Approval)
- Read-only `GET /api/v1/health`, `GET /api/v1/cms/*`, `GET /api/v1/auth/providers`, and `robots.txt` / `sitemap.xml` verification.
