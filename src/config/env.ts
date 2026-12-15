/**
 * Public frontend environment configuration.
 * Only `VITE_*` variables are exposed to the client bundle.
 * Never place secrets, private keys, or server-only credentials here.
 */
const metaEnv = (import.meta.env ?? {}) as Record<string, string | undefined>;

export const env = {
  siteUrl:
    metaEnv.VITE_SITE_URL?.replace(/\/+$/, '') ||
    'https://www.amrixtech.com',
  apiBaseUrl:
    metaEnv.VITE_API_BASE_URL?.replace(/\/+$/, '') ||
    '',
} as const;

export function isApiConfigured(): boolean {
  return env.apiBaseUrl.length > 0;
}
