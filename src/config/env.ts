/**
 * Public frontend environment configuration.
 * Only `VITE_*` variables are exposed to the client bundle.
 * Never place secrets, private keys, or server-only credentials here.
 */
export const env = {
  siteUrl:
    (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/+$/, '') ||
    'https://www.amrixtech.com',
  apiBaseUrl:
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ||
    '',
} as const;

export function isApiConfigured(): boolean {
  return env.apiBaseUrl.length > 0;
}
