import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  BACKEND_URL: z.string().default('http://localhost:4000'),
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173,https://www.amrixtech.com'),
  DATABASE_URL: z
    .string()
    .default('postgresql://postgres:postgres@localhost:5432/amrix_tech?schema=public'),
  AUTH_JWT_SECRET: z
    .string()
    .min(16)
    .default('dev-only-replace-with-32-char-random-secret'),
  AUTH_COOKIE_NAME: z.string().default('amrix_session'),
  AUTH_REFRESH_COOKIE_NAME: z.string().default('amrix_refresh'),
  AUTH_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  AUTH_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(604800),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  APPLE_CLIENT_ID: z.string().optional().default(''),
  APPLE_TEAM_ID: z.string().optional().default(''),
  APPLE_KEY_ID: z.string().optional().default(''),
  DOWNLOAD_SIGNING_SECRET: z
    .string()
    .min(16)
    .default('dev-only-download-signing-secret'),
  PAYMENT_MODE: z.enum(['sandbox', 'live']).default('sandbox'),
  PAYMENT_WEBHOOK_SECRET: z.string().default('dev-only-webhook-secret'),
  EMAIL_FROM: z.string().default('no-reply@amrixtech.com'),
  EMAIL_API_KEY: z.string().optional().default(''),
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(): AppEnv {
  return envSchema.parse(process.env);
}
