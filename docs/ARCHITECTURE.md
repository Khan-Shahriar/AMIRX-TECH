# AMRIX Tech — Complete Application Architecture & Technical Design (Phase 2 Blueprint)

**Company:** AMRIX Tech  
**Production Domain:** `https://www.amrixtech.com` (`amrixtech.com` redirects to `www.amrixtech.com`)  
**Repository:** `Khan-Shahriar/AMIRX-TECH`  
**Status:** Proposed Technical Blueprint (Phase 2 Deliverable — Awaiting Approval)

---

## 1. Architectural Separation & Repository Structure

### 1.1 Frontend Separation Decision
**Decision:** Keep a **unified React + Vite + TypeScript frontend** with lazy-loaded, permission-guarded route groups (`/`, `/portal/*`, `/admin/*`) rather than three separate frontend repositories.

**Rationale:**
- Preserves the approved homepage (`/`), shared liquid-glass design system, `BrandMark`, `ErrorBoundary`, `usePrefersReducedMotion`, and `apiClient`.
- Route-based `React.lazy()` code splitting ensures public homepage visitors never download Customer Portal or Admin Dashboard bundles.
- Avoids duplicating UI components, TypeScript API contracts, and Vercel deployment pipelines.

### 1.2 Proposed Complete Folder Structure

```text
AMIRX-TECH/
├── .github/workflows/
│   └── ci.yml                       # Frontend + Backend lint, typecheck, test, build
├── docs/
│   └── ARCHITECTURE.md              # Phase 0–17 system blueprint
├── public/                          # Public static assets
├── src/                             # Frontend Application (React 19 + Vite 8 + Tailwind 4)
│   ├── components/                  # Shared UI & 3D components
│   ├── config/                      # env.ts, routes.ts
│   ├── data/                        # Static/fallback copy & division definitions
│   ├── hooks/                       # usePrefersReducedMotion, auth/query hooks
│   ├── lib/                         # apiClient.ts, auth/error helpers
│   ├── pages/                       # Phase 6+ public pages, Phase 7 portal, Phase 8 admin
│   ├── sections/                    # Approved homepage sections
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── backend/                         # Independent Backend Application (Phase 3+)
│   ├── prisma/
│   │   ├── schema.prisma            # MySQL/TiDB data model (Phase 4)
│   │   ├── migrations/              # Versioned SQL migrations (MySQL/TiDB baseline)
│   │   ├── legacy-postgresql/       # Archived PostgreSQL schema + migration history
│   │   └── seed.ts                  # Roles, permissions, initial divisions
│   ├── src/
│   │   ├── config/                  # Validated env config (zod/envalid)
│   │   ├── common/                  # Guards, decorators, filters, interceptors, logger
│   │   ├── modules/
│   │   │   ├── health/              # /api/v1/health & /ready
│   │   │   ├── auth/                # Email/password, Google, Apple, sessions
│   │   │   ├── rbac/                # Roles, permissions, ownership guards
│   │   │   ├── users/               # Profiles & account settings
│   │   │   ├── cms/                 # Pages, divisions, services, products, insights, FAQs
│   │   │   ├── inquiries/           # Inquiries & quotations
│   │   │   ├── projects/            # Projects, milestones, updates, documents
│   │   │   ├── commerce/            # Orders, payments, subscriptions, invoices
│   │   │   ├── licensing/           # Software releases, license keys, signed downloads
│   │   │   ├── support/             # Support tickets & messages
│   │   │   ├── notifications/       # Email & in-app notifications
│   │   │   └── storage/             # Private object storage signed URLs
│   │   ├── app.module.ts
│   │   └── main.ts                  # Fastify bootstrap, CORS, Helmet, rate limiting
│   ├── test/                        # Unit & E2E API tests
│   ├── package.json
│   └── tsconfig.json
├── .env.example
├── package.json
└── README.md
```

---

## 2. System Boundary & Data Flow

```text
[ Browser: Public Site (/) | Customer Portal (/portal/*) | Admin (/admin/*) ]
         │
         │ HTTPS + JSON + HttpOnly Session / Bearer Token (/api/v1/*)
         ▼
[ Backend API: Node.js + NestJS + Fastify + TypeScript ]
    ├──► [ TiDB Cloud / MySQL (Prisma ORM) ] — Users, RBAC, CMS, Projects, Orders, Licenses
    ├──► [ Redis (Optional/Phase 13) ]    — Rate limits, job queues, session/cache
    ├──► [ Private Object Storage (S3/R2) ] — Customer files, software release binaries
    ├──► [ Payment Provider (Sandbox->Live) ] — Checkout, webhooks (idempotent)
    └──► [ Transactional Email Provider ] — Verification, password reset, receipts
```

---

## 3. Recommended Technology Stack (12 Domains)

| Domain | Recommended Choice | Rationale |
| :--- | :--- | :--- |
| **1. Public Website** | Existing React 19 + Vite 8 + Tailwind 4 | Preserves approved design & 3D WebGL hero; deployed on Vercel. |
| **2. Customer Portal** | Lazy-loaded `/portal/*` route group | Shares design system; strict `Customer` role & resource-ownership scoping. |
| **3. Admin Dashboard** | Lazy-loaded `/admin/*` route group | Permission-gated UI (`Support`, `PM`, `Content`, `Admin`, `Super Admin`). |
| **4. Backend API** | **Node.js + NestJS + Fastify + TypeScript** | Modular domain separation, strong TypeScript DI, DTO validation, OpenAPI docs. |
| **5. Auth & RBAC** | **Better Auth** or **Custom JWT + OAuth2 (Google/Apple)** with `HttpOnly` cookies | Full control over Email/Password, Google, Apple, sessions, and MySQL/TiDB RBAC tables without per-MAU SaaS lock-in. |
| **6. Database** | **TiDB Cloud Starter (MySQL-compatible) + Prisma ORM** | Relational integrity, ACID transactions for orders/licenses, typed migrations. |
| **7. File & Software Storage** | **Cloudflare R2 or AWS S3** (private buckets) | Zero-egress (R2) or standard S3 signed time-limited URLs for binaries & docs. |
| **8. Payments** | **Paddle / Lemon Squeezy (MoR) or Stripe** | Evaluated in Phase 11 against operating country, B2C taxes, and currencies. |
| **9. Notifications** | **Resend / Postmark** + DB in-app notifications | Reliable transactional email delivery + in-app read/unread feed. |
| **10. CMS** | **MySQL/TiDB-backed CMS API** (`/api/v1/cms/*`) | Draft/published workflow, slugs, SEO metadata, safe plain-text/sanitized rendering. |
| **11. Software Delivery** | **Private Bucket + Entitlement Check + Signed URL** | Server verifies active order/subscription/license before issuing short-lived URL. |
| **12. Deployment** | **Vercel** (Frontend) + **Railway / Fly.io / Render** (Backend) | Independent frontend/backend scaling with separate local/staging/prod envs. |

---

## 4. Database Architecture Overview (Phase 4 Preview)

- **Identity & Access:** `users`, `user_profiles`, `auth_accounts` (email, Google, Apple), `sessions`, `verification_tokens`, `roles`, `permissions`, `role_permissions`, `user_roles`.
- **Company Content (CMS):** `divisions`, `services`, `products`, `articles`, `faqs`, `testimonials`, `media_assets`.
- **Customer Operations:** `inquiries`, `quotations`, `projects`, `project_milestones`, `project_updates`, `project_documents`, `support_tickets`, `ticket_messages`.
- **Commerce & Delivery:** `subscription_plans`, `orders`, `order_items`, `payments`, `subscriptions`, `invoices`, `software_releases`, `licenses`, `license_activations`.
- **Platform:** `notifications`, `audit_logs`, `system_settings`.

All customer-owned tables carry `user_id` / `customer_id` foreign keys enforced server-side on every query.

---

## 5. API Architecture (`/api/v1/`)

- **Versioning:** `/api/v1/*` prefix on all endpoints.
- **Standard Response Envelope:** `{ success: true, data: T, meta?: { page, limit, total } }` and `{ success: false, error: { code, message, details? } }`.
- **Core Namespaces:** `/health`, `/auth`, `/users`, `/cms`, `/inquiries`, `/projects`, `/products`, `/orders`, `/payments/webhooks`, `/licenses`, `/downloads`, `/support`, `/notifications`, `/admin`.
- **Security Controls:** `Helmet` headers, strict CORS (`https://www.amrixtech.com`), per-route rate limiting, DTO validation (`class-validator` / `zod`), idempotency keys on payment webhooks, and audit logging for all admin mutations.

---

## 6. RBAC Matrix

| Role | Scope |
| :--- | :--- |
| **Guest** | Public CMS content, submit project inquiries. |
| **Customer** | Own profile, own inquiries/quotations, own projects, orders, licenses, downloads, own support tickets. |
| **Support Staff** | View/respond to assigned/all support tickets. |
| **Project Manager** | Manage assigned projects, milestones, updates, and customer documents. |
| **Content Manager** | Manage CMS pages, divisions, services, products, insights, FAQs, testimonials. |
| **Administrator** | User management, inquiries, orders, software releases, support, CMS. |
| **Super Administrator** | Full platform settings, role/permission management, financial & audit logs. |

---

## 7. Environment Variable Specification

### Frontend (Vercel — Public `VITE_*` only)
- `VITE_SITE_URL=https://www.amrixtech.com`
- `VITE_API_BASE_URL=https://api.amrixtech.com/api/v1` *(future)*

### Backend (Server-only — Never exposed to browser)
- `NODE_ENV`, `PORT`, `CORS_ORIGIN`
- `DATABASE_URL` (TiDB Cloud / MySQL — `sslaccept=strict` required in production), `REDIS_URL` (optional)
- `AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`
- `STORAGE_ENDPOINT`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`
- `PAYMENT_WEBHOOK_SECRET`, `PAYMENT_API_KEY`
- `EMAIL_API_KEY`, `EMAIL_FROM`
