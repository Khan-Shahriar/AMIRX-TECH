# AMRIX Tech — Database & TiDB Launch Checklist (G7)

- **Target Cluster:** `amrixtech-test` (TiDB Cloud Starter — **Free Tier, $0 spending limit**)
- **Target Database:** `amrixtech` (MySQL-compatible, strict TLS `sslaccept=strict`)
- **Migration Baseline:** `backend/prisma/migrations/20261213000000_init_mysql` (`prisma validate` passed)
- **Seed Idempotency:** `backend/prisma/seed.ts` uses `upsert` for 16 permissions, 9 roles, 51 role-permission links, 5 divisions, and optional initial `super-administrator`.

## Approval-Gated Database Operations (Do Not Run Without Separate Approval)

| # | Operation | Command | Writes Data? | Risk & Rollback Limitation | Approval Required |
|---|---|---|---|---|---|
| 1 | Read-only live connectivity check | `npx prisma db pull --print` / `/api/v1/health/ready` | No | None; verifies TLS & network allowlist | Separate approval |
| 2 | Live migration status inspection | `npx prisma migrate status` | No | None; confirms whether `20261213000000_init_mysql` is applied | Separate approval |
| 3 | Apply pending migrations | `npx prisma migrate deploy` | Yes (DDL) | Schema changes cannot be automatically rolled back by Prisma; take/verify snapshot first | **Explicit approval** |
| 4 | Seed RBAC, divisions & initial Owner | `npm run prisma:seed` (with one-time `INITIAL_ADMIN_*`) | Yes (DML) | Idempotent `upsert`; unset `INITIAL_ADMIN_*` immediately after run | **Explicit approval** |

## Backup & Free-Tier Guardrails
- Keep TiDB Cloud Starter on **$0 spending limit**; monitor 5 GiB storage / Request Unit free quota.
- Never run `prisma migrate reset` or `prisma db push --force-reset` against `amrixtech`.
