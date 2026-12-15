# AMRIX Tech — Production Environment Variable Inventory (G4)

All variables below were verified directly against `src/config/env.ts`, `backend/src/config/env.ts`, `backend/prisma/seed.ts`, and `backend/.env.example`.

## Frontend (`Vercel` — Public Browser Bundle)

| Variable | Required | Secret | Purpose | Restart/Rebuild Needed |
|---|---|---|---|---|
| `VITE_SITE_URL` | Optional (defaults to `https://www.amrixtech.com`) | No | Canonical public site URL | Yes (Vite build-time) |
| `VITE_API_BASE_URL` | **Required** for live API (`https://api.amrixtech.com/api/v1`) | No | Backend REST API base URL (must include `/api/v1`) | Yes (Vite build-time) |

## Backend (`NestJS` — Server-Only)

| Variable | Required in Prod | Secret | Purpose | Safe Validation |
|---|---|---|---|---|
| `NODE_ENV` | **Required** (`production`) | No | Enables strict env checks, secure cookies, disables Swagger | Boot fails if dev defaults used |
| `PORT` | Optional (default `4000`) | No | HTTP listen port | `GET /api/v1/health` |
| `TRUST_PROXY_HOPS` | **Required** if behind proxy (default `0`, e.g. `1`) | No | Controls Fastify `trustProxy` for `req.ip` & rate limiting | Verified in `env.ts` (`int >= 0`) |
| `FRONTEND_URL` | **Required** (`https://www.amrixtech.com`) | No | OAuth post-login redirect target & email links | Verify redirect URLs |
| `BACKEND_URL` | **Required** (`https://api.amrixtech.com`) | No | OAuth callback base URL (`BACKEND_URL/api/v1/auth/oauth/...`) | Verify OAuth callback URIs |
| `CORS_ORIGIN` | **Required** (`https://www.amrixtech.com,https://amrixtech.com`) | No | Allowed browser origins for `credentials: true` | `OPTIONS` preflight check |
| `DATABASE_URL` | **Required** | **Yes** | TiDB connection string (`?sslaccept=strict` required in prod) | `env.ts` rejects localhost/non-TLS |
| `AUTH_JWT_SECRET` | **Required** (32+ chars) | **Yes** | Signs JWT access tokens | `env.ts` rejects dev fallback |
| `AUTH_COOKIE_NAME` | Optional (`amrix_session`) | No | Access cookie name | — |
| `AUTH_REFRESH_COOKIE_NAME` | Optional (`amrix_refresh`) | No | Refresh cookie name | — |
| `AUTH_ACCESS_TTL_SECONDS` | Optional (`900`) | No | Access JWT TTL (15m) | — |
| `AUTH_TOKEN_TTL_SECONDS` | Optional (`604800`) | No | Refresh token TTL (7d) | — |
| `DOWNLOAD_SIGNING_SECRET` | **Required** | **Yes** | HMAC-SHA256 secret for 5-min software download tokens | `env.ts` rejects dev fallback |
| `PAYMENT_MODE` | Optional (`sandbox`) | No | Keep `sandbox` until live payment approval | `env.ts` Zod enum |
| `PAYMENT_WEBHOOK_SECRET` | **Required** (16+ chars) | **Yes** | Verifies raw-body webhook HMAC signatures | `env.ts` rejects dev fallback |
| `EMAIL_FROM` | **Required** (`no-reply@amrixtech.com`) | No | Verified Resend sender address | Resend domain check |
| `EMAIL_API_KEY` | **Required** | **Yes** | Resend API key (`EmailService` throws in prod if unset) | `env.ts` rejects empty in prod |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional (pair) | `SECRET` **Yes** | Enables Google OAuth in `/auth/providers` | Must both be set together |
| `APPLE_CLIENT_ID` / `APPLE_TEAM_ID` / `APPLE_KEY_ID` | Optional (group) | No (`PRIVATE_KEY` if used: **Yes**) | Enables Apple OAuth in `/auth/providers` | `TEAM_ID` & `KEY_ID` required with `CLIENT_ID` |
| `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | One-time seed only | `PASSWORD` **Yes** | Used only by `prisma/seed.ts` (min 12 chars); **unset after bootstrap** | Read in `seed.ts` only |
| `STORAGE_ENDPOINT`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY` | Planned (in `.env.example`) | Keys **Yes** | Reserved for private R2/S3 storage (not yet wired in backend code) | — |

> Every backend variable change requires restarting the backend process; every `VITE_*` change requires a Vercel rebuild.
