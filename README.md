# AMRIX Tech — Official Public Website

**Tagline:** Technology That Fits Your Life.  
**Official Domain:** [https://www.amrixtech.com](https://www.amrixtech.com) (`amrixtech.com` redirects to `www.amrixtech.com`)  
**Repository:** `Khan-Shahriar/AMIRX-TECH`

This repository contains the public-facing AMRIX Tech company homepage built with React, TypeScript, Vite, Tailwind CSS, Framer Motion, and Three.js.

## Tech Stack

- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 8 (`@tailwindcss/vite`)
- **Styling:** Tailwind CSS v4 + custom liquid-glass design tokens (`src/index.css`)
- **Animations & 3D:** Framer Motion + lazy-loaded Three.js WebGL scene (`src/components/GlobalScrollArtwork.tsx`)
- **Icons:** Lucide React
- **Linting:** Oxlint (`npm run lint`)

## Project Structure

```text
src/
├── components/
│   ├── BrandMark.tsx             # AMRIX Tech geometric logo & wordmark
│   ├── ErrorBoundary.tsx         # Root and WebGL-isolating React ErrorBoundary
│   ├── GlobalScrollArtwork.tsx   # Lazy-loaded 3D WebGL hero & scroll-to-birds artwork
│   ├── Header.tsx                # Sticky glass header, divisions dropdown, preview account menu
│   ├── LiquidGlassArtwork.tsx    # Liquid-glass 3D artwork for Final CTA
│   └── ProjectInquiryModal.tsx   # Project inquiry & contact preview modal
├── config/
│   ├── env.ts                    # Typed public environment configuration
│   └── routes.ts                 # Canonical route map for multi-experience expansion
├── data/
│   └── homepage.ts               # Divisions, services, values, process, and insight categories
├── hooks/
│   └── usePrefersReducedMotion.ts# Shared reduced-motion media query hook
├── lib/
│   └── apiClient.ts              # Typed frontend API client boundary for future backend integration
├── sections/
│   ├── HeroSection.tsx
│   ├── CompanyIntroSection.tsx   # Pinned 4-stage scroll story
│   ├── DivisionsEcosystemSection.tsx
│   ├── ServicesShowcaseSection.tsx
│   ├── FeaturedProductsSection.tsx
│   ├── WhyChooseSection.tsx
│   ├── DevelopmentProcessSection.tsx
│   ├── TestimonialsSection.tsx   # Intentionally excluded from App.tsx until verified reviews exist
│   ├── InsightsSection.tsx
│   ├── FinalCtaSection.tsx
│   └── FooterSection.tsx
├── App.tsx
├── index.css
└── main.tsx
```

## Getting Started

```bash
npm install
npm run dev
```

### Validation Commands

```bash
npm run lint       # Run Oxlint checks
npm run typecheck  # Run TypeScript compiler check (tsc -b)
npm run build      # Type-check and build production bundle
```

## Environment Variables

Copy `.env.example` to `.env.local` if you need to configure public frontend variables:

- `VITE_SITE_URL` *(public)* — Canonical site URL (`https://www.amrixtech.com`).
- `VITE_API_BASE_URL` *(public)* — Base URL for the NestJS backend REST API; **must include `/api/v1`** (for example, `http://localhost:4000/api/v1` locally or `https://api.amrixtech.com/api/v1` when hosted). Leave empty for static preview builds.

> **Security Note:** Only `VITE_*` variables are exposed to the browser bundle. Never place API secrets, database credentials, or private tokens in frontend environment variables.

### Frontend API Client Contract (`src/lib/apiClient.ts`)

- **Credentials:** All requests default to `credentials: 'include'` so `HttpOnly` session cookies (`amrix_session`, `amrix_refresh`) are sent automatically.
- **Response & Error Envelope:** Backend responses follow `{ success: true, data }` (use `apiData<T>()` to unwrap `data`, or `apiRequest<T>()` for full envelope compatibility) and errors follow `{ success: false, error: { code, message, details? } }` (thrown as `ApiClientError` preserving `status`, `code`, and `details`). Empty `204`/blank responses and malformed JSON are handled safely.
- **Request Cancellation:** Pass `signal` (`AbortSignal`) in `RequestInit`; `AbortError` rejections are preserved without triggering token refresh.
- **Single-Flight Token Refresh:** On `401` (excluding `/auth/login`, `/auth/refresh`, `/auth/register`, `/auth/verify-email`, `/auth/forgot-password`, and `/auth/reset-password`), concurrent callers share a single `POST /auth/refresh` request (`allowRefresh = false` on retry so refresh cannot loop). If refresh fails, `amrix:session-expired` is dispatched on `window`.
- **Base URL Joining:** `resolveApiUrl()` strips a duplicate leading `/api/v1` on the request path if `VITE_API_BASE_URL` already ends with `/api/v1`.

### Domain API Modules (`src/lib/api/`)

- **Structure:** Domain endpoints are organized under `src/lib/api/` (`authApi.ts`, `cmsApi.ts`, `portalApi.ts`, `adminApi.ts`, `types.ts`, and barrel `index.ts`). All domain functions use `apiData<T>()` so callers receive unwrapped `data` payloads directly without double-unwrapping.
- **Module Responsibilities:**
  - `authApi.ts`: Current user (`/auth/me`), login/register/logout, email verification, password reset, profile updates, session listing/revocation, and OAuth provider discovery/URLs.
  - `cmsApi.ts`: Public and editorial CMS endpoints for divisions, services, products, articles, and FAQs.
  - `portalApi.ts`: Customer inquiries and quotation acceptance, customer projects and updates, orders and subscriptions, licenses and signed downloads, support tickets and messages, and notifications.
  - `adminApi.ts`: Admin overview metrics, all-inquiries/quotations, all-projects updates, all-tickets status, user status/role management, audit logs, system settings, and all-orders listing.
  - `types.ts`: Shared request/response/entity TypeScript interfaces and re-exported envelope types.
- **Backward Compatibility (`src/lib/platformApi.ts`):** `platformApi.ts` remains intact as a compatibility facade preserving all existing exports and `{ success: true, data }` envelope return shapes for existing UI callers while delegating to `authApi`, `portalApi`, and `adminApi`.
- **`apiRequest()` vs `apiData()`:** Use `apiRequest<T>()` when the caller expects the full response object (such as `{ success: true, data }`); use `apiData<T>()` when the caller expects only the unwrapped `data` payload.

### Authentication & OAuth Integration (`src/context/AuthContext.tsx`, `src/pages/AuthPages.tsx`)

- **Supported Authentication Methods:** Email/password registration (with mandatory email verification), email/password login, password recovery (`/forgot-password`, `/reset-password`), and backend-driven Google/Apple OAuth when enabled.
- **Provider Discovery (`GET /auth/providers`):** `LoginPage` and `RegisterPage` query `authApi.getOAuthProviders()` on mount and only render Google or Apple buttons when the backend reports `google: true` or `apple: true` (showing loading and unavailable states otherwise).
- **OAuth Redirect & Callback Contracts:** Google OAuth redirects through `GET /api/v1/auth/oauth/google` (callback `GET /api/v1/auth/oauth/google/callback`); Apple OAuth redirects through `GET /api/v1/auth/oauth/apple` and expects an Apple `form_post` to `POST /api/v1/auth/oauth/apple/callback`. Both set `HttpOnly` auth cookies and redirect to `/portal` on success.
- **Session Restoration & Logout:** `AuthProvider` deduplicates concurrent `/auth/me` initialization/refresh requests, listens for `amrix:session-expired` from `apiClient.ts`, and always clears frontend `user` state in `logout()` (`finally { setUser(null) }`).
- **Remaining External Setup Requirements:** Live OAuth and email flows require a deployed backend (`VITE_API_BASE_URL`), `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID`/`APPLE_TEAM_ID`/`APPLE_KEY_ID`/`APPLE_PRIVATE_KEY`, and `EMAIL_API_KEY` configured on the backend host.

### Public CMS Types & Reusable Hook (`src/lib/api/types.ts`, `src/hooks/useCmsResource.ts`)

- **Backend Contract Alignment:** `CmsDivision`, `CmsService`, `CmsProduct`, `CmsProductPlan`, `CmsArticle` (using `body` and nullable `publishedAt`), and `CmsFaq` in `src/lib/api/types.ts`—along with `cmsApi.createArticle` / `cmsApi.createProduct` in `src/lib/api/cmsApi.ts`—match the Prisma models and NestJS DTOs in `backend/src/modules/cms/cms.controller.ts`.
- **Reusable CMS Hook (`useCmsResource<T>`):** Dependency-free React hook tracking `data`, `loading`, `error`, and `reload()`. When `isApiConfigured()` is `false`, it returns the caller's `fallback` immediately with zero network requests. When configured, it cancels in-flight requests via `AbortController` on unmount/reload, discards stale responses via a request ID guard, accepts empty `[]` arrays as valid responses, and falls back safely on error.
- **Frontend Unit Tests:** Run `npm test` from the repository root (`test/*.test.ts` via `node:test` and `tsx`).
- **Public CMS Pages & Sections (`src/pages/PublicPages.tsx`, `src/sections/`):**
  - **Products (`/products`, `FeaturedProductsSection`):** Loads `GET /cms/products` via `useCmsResource`, formats `priceCents` + `currency` + `isRecurring`/plan `interval`, and falls back to the approved empty-state card when unconfigured or empty (`[]`).
  - **Insights (`/insights`, `/insights/:slug`, `InsightsSection`):** Loads `GET /cms/articles` via `useCmsResource`; `/insights/:slug` (`InsightArticlePage`) resolves articles by slug from the loaded collection, renders plain-text `body` paragraphs safely without `dangerouslySetInnerHTML`, updates `document.title`/meta description, and handles unknown slugs cleanly.
  - **FAQs (`/faqs`):** Loads `GET /cms/faqs` via `useCmsResource`, sorts by `sortOrder`, groups by `category` (defaulting empty categories to `General`), and renders an accessible button/region accordion (`aria-expanded`, `aria-controls`, visible focus ring).
  - **Divisions (`/divisions`, `DivisionsEcosystemSection`) & Services (`/services`, `ServicesShowcaseSection`):** Load `GET /cms/divisions` and `GET /cms/services` via `useCmsResource` + `loadSharedCms()` (deduplicating concurrent/repeated requests across homepage sections and public pages), sorted by `sortOrder`. When `VITE_API_BASE_URL` is unset or a request fails, they fall back safely to `DIVISIONS` and `SERVICES_SHOWCASE`; valid empty `[]` responses render empty states without reverting to static data. Note: `Division` records in Prisma do not store per-capability lists or node coordinates, so homepage interactive node positions and capability tags continue to enrich known division slugs from `src/data/homepage.ts`.
- **Portal & Admin Integration Hardening (D3E.1, D3F, D3G):**
  - **Customer Portal (`src/pages/PortalPage.tsx`):** Implements account overview, inquiries & quotation acceptance (with duplicate-submit guards), projects with milestones/updates, licenses & device activation + signed download token retrieval, orders/invoices & subscriptions, support ticket creation & replies, notifications & mark-as-read, profile editing, and session revocation.
  - **Admin Dashboard (`src/pages/AdminPage.tsx`, `src/lib/adminRbac.ts`):** Role-gates tabs and API calls (`overview`, `inquiries` + quotations, `projects` + status/updates, `tickets` + status/replies, `commerce` orders & releases, `cms` articles/products, `users` search/status/roles, and `super-administrator`-only `audit` logs). Divisions/Services/FAQs admin CRUD, role/permission catalog listing, and admin broadcast announcements remain pending backend endpoints.
- **Stage E & F Production Readiness Summary:**
  - **Bootstrap & Reliability Fixes:** Fixed `AuthRateLimitGuard` `@Optional()` DI injection in `backend/src/modules/auth/auth.controller.ts` (verified live local NestJS boot on port 4000: `/api/v1/health` → `200`, `/api/v1/auth/providers` → `200`, protected routes → `401`), added a `20000ms` default `timeoutMs` (`REQUEST_TIMEOUT` 408) in `src/lib/apiClient.ts`, and added `public/robots.txt` + `public/sitemap.xml` (disallowing `/portal`, `/admin`, and auth routes from indexing).
  - **Remaining Launch Blockers (External Configuration & Approvals Required):**
    1. Deploy NestJS backend to a production host (ideally `https://api.amrixtech.com` so `sameSite: 'lax'` `HttpOnly` cookies remain same-site with `https://www.amrixtech.com`) and set `VITE_API_BASE_URL=https://api.amrixtech.com/api/v1` in Vercel.
    2. Set production secrets (`AUTH_JWT_SECRET`, `DOWNLOAD_SIGNING_SECRET`, `PAYMENT_WEBHOOK_SECRET`), `NODE_ENV=production`, `TRUST_PROXY_HOPS`, `EMAIL_API_KEY`, `GOOGLE_*`, `APPLE_*`, and private `STORAGE_*` on the backend host.
    3. Verify live TiDB (`amrixtech` with `sslaccept=strict`) migrations/seed from the hosted backend network (blocked from local sandbox via `P1001`).
    4. Run live browser E2E verification once backend hosting and provider credentials are active.
- **Stage G Production Runbooks & Launch Planning (`docs/production/`):**
  - Architecture & Hosting: [DEPLOYMENT_ARCHITECTURE.md](docs/production/DEPLOYMENT_ARCHITECTURE.md), [HOSTING_COMPARISON.md](docs/production/HOSTING_COMPARISON.md), [DOMAIN_DNS_CHECKLIST.md](docs/production/DOMAIN_DNS_CHECKLIST.md)
  - Env, Secrets & Services: [ENVIRONMENT_VARIABLES.md](docs/production/ENVIRONMENT_VARIABLES.md), [SECRET_MANAGEMENT.md](docs/production/SECRET_MANAGEMENT.md), [EXTERNAL_SERVICES_CHECKLIST.md](docs/production/EXTERNAL_SERVICES_CHECKLIST.md)
  - Database, Ops & QA: [DATABASE_LAUNCH_CHECKLIST.md](docs/production/DATABASE_LAUNCH_CHECKLIST.md), [OPERATIONS_AND_RECOVERY.md](docs/production/OPERATIONS_AND_RECOVERY.md), [LAUNCH_QA_CHECKLIST.md](docs/production/LAUNCH_QA_CHECKLIST.md), [DEPENDENCY_AUDIT.md](docs/production/DEPENDENCY_AUDIT.md), [E2E_TEST_PLAN.md](docs/production/E2E_TEST_PLAN.md)
  - Runbooks & Final Decision: [FRONTEND_DEPLOYMENT_RUNBOOK.md](docs/production/FRONTEND_DEPLOYMENT_RUNBOOK.md), [BACKEND_DEPLOYMENT_RUNBOOK.md](docs/production/BACKEND_DEPLOYMENT_RUNBOOK.md), [RELEASE_CHECKLIST.md](docs/production/RELEASE_CHECKLIST.md), [LAUNCH_BLOCKERS.md](docs/production/LAUNCH_BLOCKERS.md), [FINAL_LAUNCH_READINESS.md](docs/production/FINAL_LAUNCH_READINESS.md) — Status: **NOT READY — BLOCKING ISSUES REMAIN**.

## Future Architecture Roadmap

This repository covers **only the Public Company Website**. Future phases will separate:
1. **Public Company Website** (this application)
2. **Customer Portal** (authenticated customer dashboard, projects, products, and support)
3. **Administrative Dashboard** (CMS management for products, insights, and testimonials)
4. **Backend REST API** (separate service handling inquiries, authentication, and data persistence)

Currently, the Project Inquiry modal and Header account menu options operate as **non-functional UI previews** until the backend API is connected.

## Current Project Status (18-Phase Roadmap: Phase 0–17)

- **Deployed Services:**
  - **Public Frontend:** Deployed and **READY** on Vercel at [https://www.amrixtech.com](https://www.amrixtech.com) (`amrixtech.com` redirects to `www.amrixtech.com`).
  - **Backend API & Managed Database:** Not yet deployed to production hosting (pending external TiDB Cloud (MySQL-compatible) connection, backend host, email API key, OAuth credentials, and object storage).
- **Implemented & Tested Code Foundation (Phases 0–15):**
  - **Frontend (`src/`):** Preserved approved homepage (`/`), lazy-loaded public pages (`/about`, `/divisions`, `/services`, `/products`, `/insights`, `/contact`, `/faqs`, `/privacy`, `/terms`, `/cookies`, `/refund-policy`), Auth pages (`/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`), protected Customer Portal (`/portal/*`), RBAC-guarded Admin Dashboard (`/admin/*`), automatic single-flight `/auth/refresh` on `401`, expired-session handling, and explicit API error banners.
  - **Backend (`backend/`):** Independent NestJS + Fastify + TypeScript REST API (`/api/v1/*`) with Prisma MySQL/TiDB schema & baseline migration (`backend/prisma/migrations/20261213000000_init_mysql`; the original PostgreSQL schema + migration are archived under `backend/prisma/legacy-postgresql/`), seed script (9-role RBAC including `developer` and `finance-manager`, permission mappings, and `INITIAL_ADMIN_EMAIL`/`INITIAL_ADMIN_PASSWORD` provisioning), `scrypt` + JWT `HttpOnly` cookie Auth with `emailVerified` enforcement, atomic single-use refresh-token rotation (`/auth/refresh`), session revocation on password reset/suspension/role change, Apple JWKS RS256 identity-token verification (`iss`, `aud`, `exp`, `nonce`), Google OAuth `state` CSRF + `verified_email` validation, unsafe OAuth auto-linking prevention, auth rate limiting, strict production environment validation (`src/config/env.ts`), `EmailService` (Resend HTTP + non-production sandbox log only), project-manager `managerId` ownership enforcement, CMS, Inquiries & Quotations, Sandbox Commerce + HMAC webhooks, Licensing & signed downloads, Support Tickets, Notifications, and Admin overview/audit endpoints.
  - **Automated Tests & CI:** `.github/workflows/ci.yml` validates Frontend (`lint`, `typecheck`, `build`) and Backend (`prisma generate`, `typecheck`, `test`, `build`), including security/authorization suites in `backend/test/` (auth/OAuth/JWKS/rotation, RBAC/PM/customer ownership, webhook HMAC/dedup, license downloads, and production config checks).
- **Pending External Setup & Phase 16/17 Blockers:**
  - **Phase 16 Status (Partially Complete / Blocked on External Infrastructure & Browser DevTools):**
    - Local frontend verification passed (`oxlint` 0 warnings / 0 errors, `tsc -b`, `vite build`).
    - Local backend verification passed (`prisma validate`, `tsc --noEmit`, 14/14 unit/security/RBAC tests with mocked DB/fetch, `nest build`) and `SKIP_DB_AUTH_CHECK=true` is now strictly blocked in production.
    - **External Blockers:** No live TiDB Cloud (MySQL-compatible) `DATABASE_URL` or deployed NestJS backend host is provisioned yet (`prisma migrate status` cannot reach a live DB; `VITE_API_BASE_URL` is unset in `.env.example`), and production `EMAIL_API_KEY`, OAuth credentials, and private R2/S3 storage are not configured.
    - **Browser QA:** Pending Chrome remote debugging (`DevToolsActivePort`) connection for `1440×900`, `768×1024`, `390×844`, and `320×640` verification.
    - **Phase 17:** Live payment provider selection & activation (`PAYMENT_MODE` remains `sandbox`), production penetration testing, and backup/recovery drill remain pending.
