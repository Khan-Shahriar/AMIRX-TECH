# AMRIX Tech — Mandatory Release Gates Checklist (G13)

1. [x] Frontend `npm test` (18/18), `npm run lint` (0 warnings/errors), `npm run typecheck`, `npm run build` pass.
2. [x] Backend `npx prisma validate`, `npm run typecheck`, `npm test` (23/23), `npm run build` pass.
3. [ ] Online `npm audit --omit=dev` reviewed in root and `backend/`.
4. [ ] Backend host provisioned with all production secrets and `GET /api/v1/health` returning `200`.
5. [ ] Live TiDB `amrixtech` migration status verified (`npx prisma migrate status`) and baseline applied (`npx prisma migrate deploy`, with separate approval).
6. [ ] One-time Owner (`super-administrator`) provisioned via `prisma:seed` and `INITIAL_ADMIN_*` variables immediately unset.
7. [ ] `VITE_API_BASE_URL` set in Vercel and Preview deployment verified.
8. [ ] Live E2E smoke & browser accessibility/performance checks passed.
