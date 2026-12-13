# Legacy PostgreSQL artifacts (archived, not used by the CLI defaults)

The backend now targets **TiDB Cloud Starter (MySQL-compatible)**. The original
PostgreSQL data model and its migration history are preserved here verbatim so
no previous work is lost and a rollback remains possible.

| File | Purpose |
| --- | --- |
| `schema.postgresql.prisma` | Snapshot of the schema while `provider = "postgresql"`. |
| `migrations/20261210000000_init/migration.sql` | The original 722-line PostgreSQL baseline (enums, `JSONB`, `TIMESTAMP(3)`, `ON UPDATE CASCADE`). |
| `migrations/migration_lock.toml` | Original `provider = "postgresql"` lock file. |

## Important

- The active Prisma schema is `backend/prisma/schema.prisma` (`provider = "mysql"`)
  and the active migration history is `backend/prisma/migrations/`
  (`20261213000000_init_mysql`).
- `prisma generate`, `prisma migrate deploy`, and `prisma migrate status` all use
  these defaults, so nothing here runs by accident.
- These files are **read-only history**. Do not edit them to fix MySQL/TiDB
  issues.
- Git history also contains every version of these files; this folder exists so
  the PostgreSQL model is discoverable without archaeology.

## Rollback (only if the MySQL/TiDB cutover is abandoned)

1. Point the active `datasource` back to `provider = "postgresql"`.
2. Restore `schema.postgresql.prisma` to `backend/prisma/schema.prisma`.
3. Move `migrations/` back to `backend/prisma/migrations/` (delete the MySQL
   baseline from the working tree first).
4. `prisma generate && prisma migrate deploy` against the PostgreSQL
   `DATABASE_URL`.

A PostgreSQL `pg_dump` must exist before any data-bearing cutover; see the
Stage A audit notes.
