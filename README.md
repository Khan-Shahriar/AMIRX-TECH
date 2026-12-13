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
- `VITE_API_BASE_URL` *(public)* — Optional base URL for future backend REST API communication.

> **Security Note:** Only `VITE_*` variables are exposed to the browser bundle. Never place API secrets, database credentials, or private tokens in frontend environment variables.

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
