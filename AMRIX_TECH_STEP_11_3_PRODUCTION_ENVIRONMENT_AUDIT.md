# AMRIX Tech — Step 11.3: Production Environment Configuration Audit

**Date:** 2026-12-20  
**Status:** **WARNING / NOT VERIFIED (Remote Console Items Require Manual Owner Verification)**

> [!NOTE]
> No environment variable values were printed or modified. No deployments, restarts, DNS edits, or billing changes occurred.

---

## Platform Configuration Matrix

| Platform | Configuration | Status | Evidence | Required Action |
|---|---|---|---|---|
| **TiDB Cloud** | Database connectivity | **PASS** | Live read-only Prisma query succeeded | None |
| **TiDB Cloud** | Engine version | **PASS** | `8.0.11-TiDB-v8.5.3-serverless` | None |
| **TiDB Cloud** | TLS enforcement | **PASS** | `require_secure_transport = ON` | Keep `sslaccept=strict` in prod `DATABASE_URL` |
| **TiDB Cloud** | Table count | **PASS** | `37` tables (`36` app + `1` migration table) | None |
| **TiDB Cloud** | Seed data baseline | **PASS** | `Permission: 16`, `Role: 9`, `RolePermission: 51`, `Division: 5` | None |
| **TiDB Cloud** | Users / Active super-admins | **WARNING** | `User: 0`, `UserRole: 0`, `ActiveSuperAdmins: 0` | Approve & run Step 11.5 bootstrap after deploy |
| **TiDB Cloud** | Runtime account privileges | **PASS** (prior) | Step 9.5B verified `USAGE, SELECT, INSERT, UPDATE, DELETE` | Do not grant DDL privileges |
| **TiDB Cloud** | Console MFA, `$0` spending limit, daily snapshot, RU/storage | **NOT VERIFIED** | No `ticloud` CLI or Console login | Verify manually in TiDB Cloud Console |
| **Railway** | Project, service, GitHub link, branch, root/build/start | **NOT VERIFIED** | `railway` CLI not installed; no API token | Verify in Railway Dashboard (`backend/` root, `npm run build`, `node dist/src/main.js`) |
| **Railway** | `NODE_ENV=production` & required env vars | **NOT VERIFIED** | Remote dashboard inaccessible | Confirm all Zod-enforced keys exist (never paste values in chat) |
| **Railway** | CORS, HTTPS, secret-free logs, free/trial limits | **NOT VERIFIED** | Remote dashboard inaccessible | Confirm `CORS_ORIGIN` includes `https://amrixtech.com` & `https://www.amrixtech.com` |
| **Vercel** | Project linkage (local) | **PASS** | `.vercel/project.json` → `amirx-tech` (`prj_crPVu541qzxT3oPLv5AK6nwHg7Ox`) | None |
| **Vercel** | SPA routing config | **PASS** | `vercel.json` rewrite `/(.*) -> /index.html` | None |
| **Vercel** | Remote GitHub link, branch, domain, HTTPS, build config | **NOT VERIFIED** | `vercel` CLI missing; MCP returned `404`/`403` | Verify in Vercel Dashboard |
| **Vercel** | `VITE_API_BASE_URL` (production) | **NOT VERIFIED** | Not in local `.env.local`; remote dashboard inaccessible | Confirm set to hosted Railway `https://<host>/api/v1` |
| **Budget** | Strict `$0` compliance | **PASS** (local) / **NOT VERIFIED** (consoles) | Zero paid upgrades or billing changes performed | Confirm free/trial caps in TiDB, Railway, Vercel dashboards |

---

## Local Environment Key Names Only (Zero Values Displayed)

- `backend/.env`: `NODE_ENV`, `PORT`, `DATABASE_URL`
- `.env.local`: `VERCEL_OIDC_TOKEN`
