# AMRIX Tech — Production Deployment Architecture (G2)

## 1. Logical Architecture

```text
                    AMRIX TECH USERS
                           |
                           v
                 Public Website / Portal
               (amrixtech.com / www.amrixtech.com)
                           |
                           v
                    Vercel Frontend
            (React 19 + Vite 8 + Tailwind CSS 4)
                           |
                    HTTPS REST API (/api/v1)
                           |
                           v
                  Backend Application
              (NestJS 11 + Fastify 5, Node.js)
                           |
              +------------+------------+
              |            |            |
              v            v            v
        TiDB Cloud     Resend API   Private S3/R2
       (amrixtech)     (Email)      (Not yet wired)
```

## 2. Domain & Cookie Architecture
- **Frontend:** `https://www.amrixtech.com` (and apex `https://amrixtech.com` redirecting to `www` or vice versa) hosted on **Vercel** with SPA rewrites (`vercel.json`).
- **Backend API:** Recommended `https://api.amrixtech.com` (same registrable domain `amrixtech.com`).
- **Cookie & CORS Coupling:** `backend/src/modules/auth/auth.controller.ts` sets `amrix_session` (`path: '/'`) and `amrix_refresh` (`path: '/api/v1/auth'`) with `httpOnly: true`, `sameSite: 'lax'`, and `secure: true` (in `NODE_ENV=production`).
  - Because `www.amrixtech.com` and `api.amrixtech.com` share the `amrixtech.com` registrable domain, `sameSite: 'lax'` cookies are sent on credentialed `fetch` requests (`credentials: 'include'`) and survive OAuth top-level redirects.
  - Hosting the backend on an unrelated domain (e.g., `*.onrender.com`) without a custom `api.amrixtech.com` domain would cause browsers to block `sameSite: 'lax'` cookies on cross-site `fetch`.
- **CORS:** Set `CORS_ORIGIN=https://www.amrixtech.com,https://amrixtech.com` with `credentials: true` in `backend/src/main.ts`.

## 3. Data, Storage, Email & Observability
- **Database:** Existing **TiDB Cloud Starter** (`amrixtech-test` / `amrixtech`, MySQL-compatible, strict TLS `sslaccept=strict`).
- **Email:** **Resend** HTTP API (`backend/src/modules/notifications/email.service.ts`) using `EMAIL_API_KEY` and `EMAIL_FROM`.
- **File Storage:** `LicensingController` currently issues 5-minute HMAC-SHA256 download tokens (`DOWNLOAD_SIGNING_SECRET`) referencing `SoftwareRelease.storageKey`, while private object-storage upload/stream adapters (R2/S3 `STORAGE_*`) are not yet wired in backend code.
- **Logging & Monitoring:** Fastify structured JSON logs (`pino`) to stdout/stderr; `/api/v1/health` (public liveness) and `/api/v1/health/ready` (authenticated DB readiness).
