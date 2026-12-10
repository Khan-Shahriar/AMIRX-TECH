import { env, isApiConfigured } from '../config/env';

export interface ApiError {
  status: number;
  message: string;
}

export class ApiClientError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
  }
}

/**
 * Lightweight, typed frontend API boundary for future Phase 1+ backend integration.
 * Uses `VITE_API_BASE_URL` and fails gracefully if no backend is configured.
 */
export async function apiRequest<TResponse>(
  path: string,
  init: RequestInit = {}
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

  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      `API request failed with status ${response.status}`
    );
  }

  return (await response.json()) as TResponse;
}
