# AMRIX Tech — Frontend Deployment Runbook (Vercel) (G13)

- **Framework Preset:** Vite
- **Root Directory:** `.` (repository root)
- **Install Command:** `npm ci`
- **Build Command:** `npm run build` (`tsc -b && vite build`)
- **Output Directory:** `dist`
- **SPA Routing:** Configured via `vercel.json` (`/(.*) -> /index.html`).

## Environment Variables (Vercel Project Settings)
- `VITE_SITE_URL=https://www.amrixtech.com`
- `VITE_API_BASE_URL=https://api.amrixtech.com/api/v1` (must include `/api/v1`; requires rebuild on change)

## Procedure (Requires Explicit Approval)
1. Deploy a **Preview** build first and test public routes, `/login`, `/portal`, and `/admin` against the staging/production API.
2. Promote/deploy to **Production** only after all `RELEASE_CHECKLIST.md` gates pass.
3. **Rollback:** Reassign the production domain/alias in Vercel Deployments to the previous verified deployment.
