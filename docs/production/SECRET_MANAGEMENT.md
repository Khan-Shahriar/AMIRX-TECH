# AMRIX Tech — Secret Management & Initial Admin Provisioning (G5)

## 1. Secret Requirements & Rotation Impact

| Secret | Minimum Requirement | Must Match Across Instances | Rotation Impact |
|---|---|---|---|
| `AUTH_JWT_SECRET` | >= 32 chars CSPRNG (e.g. 64-char hex / 48-byte base64url) | Yes | Immediately invalidates all active `amrix_session` access JWTs (users re-authenticate via refresh cookie or login) |
| `DOWNLOAD_SIGNING_SECRET` | >= 32 chars CSPRNG (not dev fallback) | Yes | Invalidates outstanding 5-minute signed download tokens (users request a fresh token) |
| `PAYMENT_WEBHOOK_SECRET` | >= 16 chars (provider-issued signing secret) | Yes | Must be coordinated with the payment provider webhook settings |
| `EMAIL_API_KEY` | Resend API key (`re_...`) | Yes | No user session impact; old key can be revoked after rollout |
| `GOOGLE_CLIENT_SECRET` | Google Cloud OAuth client secret | Yes | Breaks Google OAuth until updated in Google Console & backend |
| `DATABASE_URL` | TiDB user/password with `?sslaccept=strict` | Yes | Requires simultaneous credential update & restart |

### Safe Local Secret Generation (Do Not Print or Commit Outputs)
```powershell
# Generate a 48-byte URL-safe random secret (run locally; paste directly into host secret manager)
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

## 2. Initial Administrator (Owner) Provisioning Audit
Inspected in `backend/prisma/seed.ts` (lines 199–228):
- **Trigger:** Manual execution of `npm run prisma:seed` (not automatic on app boot).
- **Behavior:** Reads `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` (requires length >= 12), hashes with `scrypt` (`hashPassword`), upserts `User` (`emailVerified: true`, `status: 'ACTIVE'`), and assigns the `super-administrator` role idempotently via `userRole.upsert`.
- **Risks & Mitigations:**
  - Because `prisma.user.upsert` updates `emailVerified` and `status` on re-run (and only sets `passwordHash` on `create`), **do not** leave `INITIAL_ADMIN_EMAIL`/`INITIAL_ADMIN_PASSWORD` in persistent runtime env vars.
  - **Recommended One-Time Bootstrap:** Set `INITIAL_ADMIN_EMAIL` and a randomly generated temporary `INITIAL_ADMIN_PASSWORD` only for the single approved `prisma:seed` run, **immediately unset both variables**, log in once, and change the password via `/forgot-password` → `/reset-password` (which also revokes existing sessions).
