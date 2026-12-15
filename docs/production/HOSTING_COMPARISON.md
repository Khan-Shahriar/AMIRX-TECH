# AMRIX Tech — Backend Hosting Comparison (G3)

> **Scope Note:** Frontend is already hosted on **Vercel**. This comparison evaluates options for the standalone **NestJS 11 + Fastify 5** backend (`backend/dist/src/main.js`). Pricing and quotas below reflect standard structural trade-offs; exact provider billing must be verified directly on the chosen provider's pricing page before activation.

| Option | Process Model | Cold Starts / Sleep | Custom Domain (`api.amrixtech.com`) | TiDB Outbound TLS | Operational Complexity | Production Suitability |
|---|---|---|---|---|---|---|
| **Dedicated Node PaaS (e.g., Railway / Render / Fly.io paid tier)** | Always-on Node process (`node dist/src/main.js`) | None on paid always-on tiers (free tiers typically sleep or cap hours) | Built-in TLS + CNAME | Full outbound TCP/TLS to TiDB port `4000` | Low (Git deploy + env vars + healthcheck `/api/v1/health`) | **Recommended** for NestJS + Fastify + `rawBody` + rate-limit state |
| **Container Hosting (e.g., Cloud Run / ECS Fargate / DigitalOcean App Platform)** | Docker container (`Dockerfile` + `node dist/src/main.js`) | Configurable min instances (`0` = cold start; `1` = always warm) | Supported via load balancer / domain mapping | Full outbound TCP/TLS | Medium (Dockerfile + container registry + IAM) | High for scale, higher setup overhead |
| **Vercel Serverless Functions** | Ephemeral serverless adapter | Cold starts; short execution limits; in-memory `AuthRateLimitGuard` buckets do not persist across invocations | Supported | Outbound TLS works, but requires pooling | High (requires adapting Fastify + `rawBody` + removing stateful in-memory rate-limit assumptions) | **Not recommended** without Redis rate limiting & serverless refactor |

## Recommendation
- **Recommended Backend Host:** An **always-on Node.js PaaS** (e.g., Railway Hobby/Pro or Render Starter/Standard) running `npm run build && npm run start:prod` with custom domain `api.amrixtech.com`, `HEALTHCHECK /api/v1/health`, and `TRUST_PROXY_HOPS=1` (matching the platform's single reverse proxy).
- **Cost & Approval Policy:** Free/trial tiers sleep on inactivity and are unsuitable for live customer auth/webhooks. Activating any paid hosting plan requires separate explicit user approval. TiDB remains strictly on **TiDB Cloud Starter Free ($0)**.
