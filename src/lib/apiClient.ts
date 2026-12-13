import { env, isApiConfigured } from '../config/env';

export class ApiClientError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
  }
}

let inFlightRefresh: Promise<boolean> | null = null;

async function attemptTokenRefresh(): Promise<boolean> {
  if (!isApiConfigured()) return false;
  if (inFlightRefresh) return inFlightRefresh;

  inFlightRefresh = (async () => {
    try {
      const res = await fetch(`${env.apiBaseUrl}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

/**
 * Typed frontend API boundary with automatic single-flight refresh-token rotation
 * on 401 responses and explicit session-expired notifications.
 */
export async function apiRequest<TResponse>(
  path: string,
  init: RequestInit = {},
  allowRefresh = true
): Promise<TResponse> {
  if (!isApiConfigured()) {
    throw new ApiClientError(
      503,
      'Backend API base URL (VITE_API_BASE_URL) is not configured.'
    );
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${env.apiBaseUrl}${normalizedPath}`;

  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });

  if (
    response.status === 401 &&
    allowRefresh &&
    !normalizedPath.startsWith('/auth/login') &&
    !normalizedPath.startsWith('/auth/refresh')
  ) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      return apiRequest<TResponse>(path, init, false);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('amrix:session-expired'));
    }
  }

  if (!response.ok) {
    let message = `API request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as {
        error?: { message?: string };
      };
      if (body?.error?.message) {
        message = body.error.message;
      }
    } catch {
      // keep default status message
    }
    throw new ApiClientError(response.status, message);
  }

  return (await response.json()) as TResponse;
}
