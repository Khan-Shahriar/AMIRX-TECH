# AMRIX Tech — Backend Deployment Runbook (NestJS + Fastify) (G13)

- **Root Directory:** `backend`
- **Node Runtime:** Node.js 22+ (tested on Node v24.22.3)
- **Install & Generate:** `npm ci && npx prisma generate`
- **Build Command:** `npm run build` (`nest build` → outputs `dist/src/main.js`)
- **Start Command:** `npm run start:prod` (`node dist/src/main.js`)
- **Port Binding:** `0.0.0.0:$PORT` (default `4000`)
- **Health Check Path:** `GET /api/v1/health` → `200 { "status": "ok", "service": "amrix-tech-backend" }`

## Required Production Configuration
- Set `NODE_ENV=production`, `TRUST_PROXY_HOPS=1` (matching reverse proxy), `CORS_ORIGIN=https://www.amrixtech.com,https://amrixtech.com`, `FRONTEND_URL=https://www.amrixtech.com`, `BACKEND_URL=https://api.amrixtech.com`, `DATABASE_URL` (`?sslaccept=strict`), `AUTH_JWT_SECRET`, `DOWNLOAD_SIGNING_SECRET`, `PAYMENT_WEBHOOK_SECRET`, `PAYMENT_MODE=sandbox`, `EMAIL_FROM`, `EMAIL_API_KEY`, and OAuth credentials if enabled.
- Attach custom domain `api.amrixtech.com` so `sameSite: 'lax'` cookies remain same-site with `www.amrixtech.com`.
- **Rollback Limitation:** Code rollbacks redeploy the prior artifact/commit; schema migrations (`prisma migrate deploy`) are forward-only and require database snapshot restoration to revert.
