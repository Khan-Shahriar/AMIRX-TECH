# AMRIX Tech — Step 10.6: TiDB, Railway & Vercel Infrastructure Readiness Report

**Date:** 2026-12-20  
**Scope:** Read-only verification of TiDB Cloud, Railway backend, Vercel frontend, production environment variable requirements, and strict `$0` budget compliance.  
**Status:** **WARNING / NOT VERIFIED (Provider Console Checks Required Manually)**

> [!NOTE]
> No deployments, restarts, DNS changes, environment variable edits, database modifications, or billing changes were performed. No secret values were printed or inspected. `backend/evm.env.txt` was preserved untouched.

---

## 1. TiDB Cloud Starter Verification

### Live Read-Only Database Checks (Re-verified 2026-12-20)

| Check | Result | Status |
|---|---|---|
| Connectivity | Connected cleanly via read-only Prisma client | **PASS** |
| Engine version | `8.0.11-TiDB-v8.5.3-serverless` | **PASS** |
| `require_secure_transport` | `ON` (TLS enforced) | **PASS** |
| `Permission` count | `16` (matches baseline) | **PASS** |
| `Role` count | `9` (matches baseline) | **PASS** |
| `RolePermission` count | `51` (matches baseline) | **PASS** |
| `Division` count | `5` (matches baseline) | **PASS** |
| `User` / `UserRole` count | `0` / `0` | **PASS** (baseline) |
| `ActiveSuperAdmins` | `0` | **WARNING** (bootstrap prepared in Step 10.5) |
| Runtime grants (from Step 9.5B) | `USAGE`, `SELECT`, `INSERT`, `UPDATE`, `DELETE` only | **PASS** (prior audit) |

### Console Checks Requiring Manual Verification (`ticloud` CLI not installed)

| Check | Status |
|---|---|
| TiDB Cloud Console MFA enabled | **NOT VERIFIED** |
| Strict `$0` spending limit enabled | **NOT VERIFIED** |
| Daily automated snapshot / backup status | **NOT VERIFIED** |
| Physical storage consumption (free tier cap) | **NOT VERIFIED** |
| Monthly Request Unit (RU) consumption | **NOT VERIFIED** |

---

## 2. Railway Backend Verification

- `railway` CLI is **not installed** in this environment; no Railway API token is available.
- **Status:** **NOT VERIFIED** (manual inspection required in Railway Dashboard).
- Local build & start configuration verified from `backend/package.json`:
  - Build: `npm run build` (`nest build`)
  - Start: `npm run start:prod` (`node dist/src/main.js`)
  - Health endpoint: `GET /api/v1/health` (public) and `GET /api/v1/health/ready` (returns `503` when DB unavailable)
  - Manual checks needed in Railway Dashboard: deployment status, runtime Node version, env var presence (names only), logs free of secrets, restart policy, resource/trial credit status, no payment upgrade.

---

## 3. Vercel Frontend Verification

- Local linkage verified from `.vercel/project.json` and `vercel.json`:
  - Project name: `amirx-tech`
  - Project ID: `prj_crPVu541qzxT3oPLv5AK6nwHg7Ox`
  - Org/Team ID: `team_kROq4CObrJyxrMUvmj1SHbtx`
  - SPA rewrite rule configured in `vercel.json`: `/(.*) -> /index.html`
- `vercel` CLI is **not installed** locally.
- Read-only Vercel MCP query against `prj_crPVu541qzxT3oPLv5AK6nwHg7Ox` / `team_kROq4CObrJyxrMUvmj1SHbtx` returned `404 not_found` / `403 forbidden` (connected MCP account lacks access to that team/project).
- **Status:** **NOT VERIFIED** (manual inspection required in Vercel Dashboard for deployment status, custom domain HTTPS, connected GitHub branch, and `VITE_API_BASE_URL` configuration).

---

## 4. Environment Variable Checklist (Key Names Only — Zero Values Printed)

Local `backend/.env` currently defines only these **3 keys** (local audit/dev config):
- `NODE_ENV`
- `PORT`
- `DATABASE_URL`

Required **production** backend variable names (enforced by Zod schema in `backend/src/config/env.ts` when `NODE_ENV=production`):
- `NODE_ENV=production`
- `PORT`
- `TRUST_PROXY_HOPS` (match Railway proxy hop count)
- `DATABASE_URL` (must be non-localhost and include `sslaccept=strict`)
- `FRONTEND_URL` (must start with `https://`)
- `BACKEND_URL`
- `CORS_ORIGIN` (explicit origins only — no `*`)
- `AUTH_JWT_SECRET` (unique, >= 32 chars)
- `DOWNLOAD_SIGNING_SECRET` (unique, >= 16 chars)
- `PAYMENT_WEBHOOK_SECRET` (unique, >= 16 chars)
- `PAYMENT_MODE` (`sandbox` until live payments approved)
- `EMAIL_FROM`, `EMAIL_API_KEY`
- Optional OAuth: `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`; `APPLE_CLIENT_ID` + `APPLE_TEAM_ID` + `APPLE_KEY_ID`
- Temporary one-time only (delete immediately after Step 10.5): `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`

Required **production** frontend variable names (`.env.example`):
- `VITE_SITE_URL` (`https://www.amrixtech.com`)
- `VITE_API_BASE_URL` (hosted backend URL ending in `/api/v1`)

---

## 5. Strict `$0` Budget Compliance

- **No** paid services enabled, **no** billing changes, **no** payment methods added, **no** upgrades performed during Step 10.
- TiDB Cloud Console `$0` spending limit and Railway/Vercel free/trial limits remain **NOT VERIFIED** pending manual owner dashboard check.
