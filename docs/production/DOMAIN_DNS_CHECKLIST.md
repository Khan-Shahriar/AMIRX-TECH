# AMRIX Tech — Domain, DNS, CORS & Cookie Readiness Checklist (G8)

## Proposed DNS & Origin Topology (Example Only — Do Not Modify DNS Without Approval)
- `amrixtech.com` / `www.amrixtech.com` → **Vercel** frontend (`CNAME` / `A` per Vercel project instructions)
- `api.amrixtech.com` → **Backend Node PaaS** (`CNAME` to provider hostname)
- Email DNS (Resend): `SPF` (`TXT`), `DKIM` (`TXT`/`CNAME`), and optional `DMARC` (`TXT`) on `amrixtech.com`

## CORS & Cookie Alignment
- Backend `CORS_ORIGIN`: `https://www.amrixtech.com,https://amrixtech.com` with `credentials: true`.
- Backend cookies (`auth.controller.ts`): `httpOnly: true`, `sameSite: 'lax'`, `secure: true` (when `NODE_ENV=production`).
- **Important:** Using `api.amrixtech.com` keeps API requests **same-site** with `www.amrixtech.com`, so `sameSite: 'lax'` cookies are transmitted on `fetch(..., { credentials: 'include' })` and OAuth redirects.

## Browser & CLI Validation Steps (Post-Deploy)
1. **HTTPS & TLS:** Verify valid TLS certificates on `www.amrixtech.com` and `api.amrixtech.com`.
2. **CORS Preflight:** `curl -i -X OPTIONS https://api.amrixtech.com/api/v1/auth/login -H "Origin: https://www.amrixtech.com" -H "Access-Control-Request-Method: POST"` → expect `Access-Control-Allow-Credentials: true`.
3. **Cookie Creation & Transmission:** Sign in via `/login` and confirm `Set-Cookie` has `HttpOnly; Secure; SameSite=Lax` and `/auth/me` returns `200` on reload.
4. **Mixed Content:** Confirm zero `http://` asset or API requests in browser DevTools Console/Network.
