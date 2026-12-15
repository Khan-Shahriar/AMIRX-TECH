# AMRIX Tech — Dependency & Supply-Chain Audit (G11)

- **Audit Status:** **BLOCKED** (Offline sandbox cannot reach `https://registry.npmjs.org/-/npm/v1/security/advisories/bulk`: `getaddrinfo ENOTFOUND registry.npmjs.org`).
- **Policy:** No dependencies were installed, removed, or upgraded in Stages D–G.
- **Frontend Manifest (`package.json`):** React `19.3.1`, Vite `8.4.0`, TypeScript `~7.0.2`, Tailwind CSS `4.3.5`, React Router `7.18.7`, Framer Motion `15.0.1`, Three.js `0.187.0`, `oxlint` `1.94.0`.
- **Backend Manifest (`backend/package.json`):** NestJS `11.0.11`, Fastify `5.2.2`, Prisma `6.5.0`, Zod `3.24.2`, `jsonwebtoken` `9.0.2`, TypeScript `5.8.2`.
- **Required Pre-Launch Action:** Run `npm audit --omit=dev` in both repository root and `backend/` from an online workstation/CI runner and obtain separate approval before upgrading any flagged package.
