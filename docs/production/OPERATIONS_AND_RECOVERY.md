# AMRIX Tech — Monitoring, Logging, Backup & Incident Response (G9)

## 1. Monitoring & Health Checks
- **Public Liveness:** `GET /api/v1/health` → `200 { "status": "ok", "service": "amrix-tech-backend" }` (configure host uptime monitor + Vercel synthetic checks).
- **Authenticated DB Readiness:** `GET /api/v1/health/ready` (requires auth; runs `SELECT 1` on TiDB).
- **Logging:** Fastify structured JSON logs (`pino`) with request IDs (`reqId`). `GlobalHttpExceptionFilter` logs 5xx stack traces server-side and returns sanitized `{ success: false, error: { code, message } }` to clients. Never log `DATABASE_URL`, JWTs, cookies, or OAuth secrets.

## 2. Backup & Recovery (TiDB Free Tier)
- TiDB Cloud Starter free tier provides basic automated snapshots per TiDB policy; **do not** enable paid backup add-ons without approval.
- Before any approved schema migration, verify cluster snapshot availability in TiDB Console and export non-PII reference data if needed.
- **Target RPO/RTO:** Not yet benchmarked on live host (pending Stage E/live host setup).

## 3. Incident Response Playbook
- **Backend Outage:** Check host logs and `GET /api/v1/health`; roll back to previous container/build if caused by a deploy.
- **Database Connection Failure:** Check TiDB Console status, IP allowlist, and `sslaccept=strict` connection limit (`connection_limit=10`).
- **Secret Compromise:** Rotate compromised secret (`AUTH_JWT_SECRET`, `DOWNLOAD_SIGNING_SECRET`, `PAYMENT_WEBHOOK_SECRET`, `EMAIL_API_KEY`) immediately in host secret manager and restart backend.
- **Deployment Regression:** Roll back Vercel deployment to prior production alias or revert backend release.
