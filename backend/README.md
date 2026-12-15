# AMRIX Tech Backend API

Independent Node.js + NestJS 11 + Fastify 5 + TypeScript REST API (`/api/v1/*`) backed by TiDB Cloud (MySQL-compatible) and Prisma 6 ORM.

## Scripts

```bash
npm install
npx prisma generate
npm run dev        # Start in watch mode
npm run typecheck  # TypeScript check
npm test           # Run test/*.test.ts
npm run build      # Production build (dist/src/main.js)
npm run start:prod # Run compiled production server (node dist/src/main.js)
```

## Endpoints

- **Health:** `GET /api/v1/health` (public, minimal), `GET /api/v1/health/ready` (authenticated DB check)
- **API Docs (OpenAPI/Swagger):** `GET /api/docs` (development/test only; disabled in `production`)
- **Auth & RBAC:** `/api/v1/auth/*`
- **CMS & Public Content:** `/api/v1/cms/*`
- **Inquiries & Projects:** `/api/v1/inquiries/*`, `/api/v1/projects/*`
- **Commerce & Licensing:** `/api/v1/commerce/*`, `/api/v1/licenses/*`
- **Support, Notifications & Admin:** `/api/v1/support/*`, `/api/v1/notifications/*`, `/api/v1/admin/*`

## Security & Operations Configuration (D2B)

- **Reverse Proxy (`TRUST_PROXY_HOPS`):** Defaults to `0` (`trustProxy: false`). When deploying behind a trusted reverse proxy or load balancer, set `TRUST_PROXY_HOPS` to the exact number of trusted proxy hops (non-negative integer) for your hosting topology so `req.ip` reflects the real client IP without trusting arbitrary `X-Forwarded-For` headers.
- **Auth Rate Limiter (`AuthRateLimitGuard`):** Enforces 12 requests per 60-second window per normalized `(ip, routePath)` (stripping query parameters). Bounded to `MAX_BUCKETS = 10000` with expired-entry pruning and a shared fail-closed overflow bucket when active capacity is exhausted.
- **Webhook Signature & Replay Protection (`POST /api/v1/commerce/payments/webhook`):** Uses NestJS `rawBody: true` and verifies `x-amrix-signature` (HMAC-SHA256) over `${x-amrix-timestamp}.${rawBody}` (`Buffer`) using `timingSafeEqual`, enforcing a maximum `±300s` clock skew on `x-amrix-timestamp` and `providerEventId` unique-constraint idempotency (`P2002` safe).
- **Apple OAuth `form_post`:** `POST /api/v1/auth/oauth/apple/callback` parses `application/x-www-form-urlencoded` bodies via `@nestjs/platform-fastify`'s built-in URL-encoded parser (`@fastify/formbody`) and responds with an explicit `302` redirect after validating state, nonce, and Apple JWKS RS256 signature.
- **Known Dependency Advisories (Accepted / Documented in D2B):**
  - `zod@3.25.76` (high, `GHSA-mrhx-c7xc-m3w5` — kept on `3.x` in D2B to avoid breaking `4.x` upgrade; only validates trusted startup `process.env`).
  - `deepmerge-ts` / `effect` via `prisma@6.19.3` → `@prisma/config` (high — CLI/config only, kept on Prisma 6).
  - `glob` / `minimatch` via `@nestjs/cli@11.0.24` (moderate — dev-only build CLI, kept on Nest CLI 11).
