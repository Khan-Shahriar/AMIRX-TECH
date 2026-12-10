# AMRIX Tech Backend API

Independent Node.js + NestJS + Fastify + TypeScript REST API (`/api/v1/*`) backed by PostgreSQL and Prisma ORM.

## Scripts

```bash
npm install
npx prisma generate
npm run dev        # Start in watch mode
npm run typecheck  # TypeScript check
npm run build      # Production build (dist/)
npm run start:prod # Run compiled production server
```

## Endpoints

- **Health:** `GET /api/v1/health`, `GET /api/v1/health/ready`
- **API Docs (OpenAPI/Swagger):** `GET /api/docs`
- **Auth & RBAC:** `/api/v1/auth/*`, `/api/v1/users/*`
- **CMS & Public Content:** `/api/v1/cms/*`
- **Inquiries & Projects:** `/api/v1/inquiries/*`, `/api/v1/projects/*`
- **Commerce & Licensing:** `/api/v1/products/*`, `/api/v1/orders/*`, `/api/v1/payments/*`, `/api/v1/licenses/*`, `/api/v1/downloads/*`
- **Support, Notifications & Admin:** `/api/v1/support/*`, `/api/v1/notifications/*`, `/api/v1/admin/*`
