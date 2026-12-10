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

- **Frontend Deployment:** Public frontend is **READY** on Vercel at [https://www.amrixtech.com](https://www.amrixtech.com) (`amrixtech.com` redirects to `www.amrixtech.com`).
- **Implemented Code Foundation (Phases 0–15 code-level groundwork):**
  - **Frontend (`src/`):** Preserved approved homepage (`/`), lazy-loaded public pages (`/about`, `/divisions`, `/services`, `/products`, `/insights`, `/contact`, `/faqs`, `/privacy`, `/terms`, `/cookies`, `/refund-policy`), Auth pages (`/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`), protected Customer Portal (`/portal/*`), and RBAC-guarded Admin Dashboard (`/admin/*`).
  - **Backend (`backend/`):** Independent NestJS + Fastify + TypeScript REST API (`/api/v1/*`) with Prisma PostgreSQL schema & initial SQL migration (`backend/prisma/migrations/20261210000000_init`), seed script, `scrypt` + JWT `HttpOnly` cookie Auth with `emailVerified` enforcement, refresh-token rotation (`/auth/refresh`), session management (`/auth/sessions`), Google & Apple OAuth callbacks, `EmailService` (Resend HTTP + sandbox log fallback), 7-role RBAC, CMS, Inquiries & Quotations, Projects, Sandbox Commerce + HMAC webhooks, Licensing & signed downloads, Support Tickets, Notifications, and Admin overview/audit endpoints.
  - **CI & Verification:** `.github/workflows/ci.yml` validates Frontend (`lint`, `typecheck`, `build`) and Backend (`prisma generate`, `typecheck`, `test`, `build`).
- **Pending Operational & Production Launch Items (Phases 16–17):**
  - Provisioning live managed PostgreSQL (and running `prisma migrate deploy` + `seed`), backend hosting, private object storage (R2/S3), Redis/queues if needed, Resend/email API key, and Google/Apple OAuth credentials.
  - Live payment provider selection & activation (currently `PAYMENT_MODE=sandbox`).
  - Full end-to-end integration tests, multi-viewport browser QA (`1440×900`, `768×1024`, `390×844`, `320×640`), security penetration testing, and backup restore verification.
