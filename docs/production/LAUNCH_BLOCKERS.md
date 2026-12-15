# AMRIX Tech — Final Launch Blocker Register (G14)

| ID | Description | Severity | Category | Evidence | Required Action | Approval / Cost |
|---|---|---|---|---|---|---|
| B-01 | Production backend host not provisioned | **Critical** | Infrastructure | Local `node dist/src/main.js` verified only locally | Deploy NestJS backend to always-on Node PaaS | Separate approval; hosting cost |
| B-02 | `VITE_API_BASE_URL` unset in Vercel | **Critical** | Frontend/API | `.env.example` unset; no `.env` | Set `VITE_API_BASE_URL=https://api.amrixtech.com/api/v1` in Vercel & rebuild | Separate approval; $0 |
| B-03 | Production secrets unset (`AUTH_JWT_SECRET`, `DOWNLOAD_SIGNING_SECRET`, `PAYMENT_WEBHOOK_SECRET`) | **Critical** | Security | `backend/.env` only sets `NODE_ENV`, `PORT`, `DATABASE_URL` | Generate CSPRNG secrets & configure in backend host | Separate approval; $0 |
| B-04 | Live TiDB `amrixtech` migration/seed unverified | **High** | Database | `prisma migrate status` blocked by sandbox `P1001` | Run read-only `migrate status`, then approved `migrate deploy` | Separate approval; $0 (Free tier) |
| B-05 | Initial Owner (`super-administrator`) not provisioned | **High** | Security/IAM | `INITIAL_ADMIN_*` unset | One-time `prisma:seed` with temp password, then unset vars | Separate approval; $0 |
| B-06 | `EMAIL_API_KEY` (Resend) & sender DNS unconfigured | **High** | Email | `backend/.env` unset; prod `EmailService` throws | Configure Resend API key & SPF/DKIM DNS | Separate approval; provider tier |
| B-07 | Google & Apple OAuth credentials unconfigured | **Medium** | Auth/OAuth | `GOOGLE_*`, `APPLE_*` unset | Configure Google/Apple OAuth apps & callback URIs | Separate approval |
| B-08 | Private R2/S3 storage upload/stream adapter incomplete | **Medium** | Storage | `LicensingController` issues signed tokens only | Wire R2/S3 SDK & configure `STORAGE_*` | Separate approval; storage tier |
| B-09 | Live payments deferred (`PAYMENT_MODE=sandbox`) | **Medium** | Commerce | `env.ts` defaults to `sandbox` | Keep `sandbox` until provider approval | Separate approval |
| B-10 | Live browser E2E, Lighthouse & axe QA not run | **High** | QA | Only local unit/static tests run | Execute `E2E_TEST_PLAN.md` against live staging | After B-01..B-06 |
| B-11 | `npm audit --omit=dev` blocked offline | **Medium** | Supply Chain | `getaddrinfo ENOTFOUND registry.npmjs.org` | Run `npm audit` from online environment | Separate approval for upgrades |
| B-12 | `api.amrixtech.com` DNS & TLS not configured | **High** | Networking | Proposed only in G8 | Configure DNS CNAME & verify `sameSite: 'lax'` cookies | Separate approval |
| B-13 | Uptime monitoring & backup restore drill unverified | **Medium** | Operations | No external monitor configured | Configure `/api/v1/health` monitor & snapshot check | Separate approval |
