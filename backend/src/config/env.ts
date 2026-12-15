import { z } from 'zod';

const DEV_JWT_FALLBACK = 'dev-only-replace-with-32-char-random-secret';
const DEV_DOWNLOAD_FALLBACK = 'dev-only-download-signing-secret';
const DEV_WEBHOOK_FALLBACK = 'dev-only-webhook-secret';

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    TRUST_PROXY_HOPS: z.preprocess((v) => {
      if (v === undefined) return 0;
      if (typeof v === 'number') return v;
      if (typeof v === 'string') {
        const trimmed = v.trim();
        if (!/^\d+$/.test(trimmed)) return NaN;
        return Number(trimmed);
      }
      return NaN;
    }, z.number().int().min(0)),
    FRONTEND_URL: z.string().default('http://localhost:5173'),
    BACKEND_URL: z.string().default('http://localhost:4000'),
    CORS_ORIGIN: z
      .string()
      .default('http://localhost:5173,https://www.amrixtech.com'),
    DATABASE_URL: z
      .string()
      .default('mysql://root@localhost:3306/amrixtech'),
    AUTH_JWT_SECRET: z.string().min(16).default(DEV_JWT_FALLBACK),
    AUTH_COOKIE_NAME: z.string().default('amrix_session'),
    AUTH_REFRESH_COOKIE_NAME: z.string().default('amrix_refresh'),
    AUTH_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
    AUTH_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(604800),
    GOOGLE_CLIENT_ID: z.string().optional().default(''),
    GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
    APPLE_CLIENT_ID: z.string().optional().default(''),
    APPLE_TEAM_ID: z.string().optional().default(''),
    APPLE_KEY_ID: z.string().optional().default(''),
    DOWNLOAD_SIGNING_SECRET: z.string().min(16).default(DEV_DOWNLOAD_FALLBACK),
    PAYMENT_MODE: z.enum(['sandbox', 'live']).default('sandbox'),
    PAYMENT_WEBHOOK_SECRET: z.string().default(DEV_WEBHOOK_FALLBACK),
    EMAIL_FROM: z.string().default('no-reply@amrixtech.com'),
    EMAIL_API_KEY: z.string().optional().default(''),
    SKIP_DB_AUTH_CHECK: z.string().optional().default('false'),
  })
  .superRefine((val, ctx) => {
    if (Boolean(val.GOOGLE_CLIENT_ID) !== Boolean(val.GOOGLE_CLIENT_SECRET)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must both be set together',
      });
    }

    if (
      val.APPLE_CLIENT_ID &&
      (!val.APPLE_TEAM_ID || !val.APPLE_KEY_ID)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'APPLE_TEAM_ID and APPLE_KEY_ID are required when APPLE_CLIENT_ID is set',
      });
    }

    if (val.NODE_ENV === 'production') {
      if (
        val.AUTH_JWT_SECRET === DEV_JWT_FALLBACK ||
        val.AUTH_JWT_SECRET.length < 32
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'Production requires a unique AUTH_JWT_SECRET of at least 32 characters',
        });
      }
      if (val.DOWNLOAD_SIGNING_SECRET === DEV_DOWNLOAD_FALLBACK) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'Production requires a unique DOWNLOAD_SIGNING_SECRET',
        });
      }
      if (
        val.PAYMENT_WEBHOOK_SECRET === DEV_WEBHOOK_FALLBACK ||
        val.PAYMENT_WEBHOOK_SECRET.length < 16
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'Production requires a unique PAYMENT_WEBHOOK_SECRET',
        });
      }
      if (
        !val.DATABASE_URL ||
        val.DATABASE_URL.includes('localhost') ||
        val.DATABASE_URL.includes('127.0.0.1')
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Production requires a non-localhost DATABASE_URL',
        });
      }
      if (!/[?&]sslaccept=strict\b/.test(val.DATABASE_URL)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'Production requires DATABASE_URL to enable TLS with sslaccept=strict',
        });
      }
      if (!val.EMAIL_API_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Production requires EMAIL_API_KEY',
        });
      }
      if (!val.FRONTEND_URL.startsWith('https://')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Production FRONTEND_URL must use https://',
        });
      }
      if (val.CORS_ORIGIN.includes('*')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Production CORS_ORIGIN must not use wildcard *',
        });
      }
      if (val.SKIP_DB_AUTH_CHECK === 'true') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'SKIP_DB_AUTH_CHECK cannot be enabled in production',
        });
      }
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(source: Record<string, string | undefined> = process.env): AppEnv {
  return envSchema.parse(source);
}

/**
 * Converts a non-negative proxy hop count into a Fastify 5 `trustProxy` setting.
 * Returns `false` when disabled (0), or a hop-bounded `TrustProxyFunction`
 * so `trustProxy: true` is never enabled unconditionally.
 */
export function resolveTrustProxy(
  hops: number
): false | ((address: string, hop: number) => boolean) {
  if (hops <= 0) return false;
  return (_address: string, hop: number) => hop < hops;
}
