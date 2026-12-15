import { env, isApiConfigured } from '../config/env';

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR',
    details?: unknown
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiRequestOptions extends RequestInit {
  /** Override base URL (defaults to `env.apiBaseUrl`). */
  baseUrl?: string;
  /** Request timeout in milliseconds (defaults to 20000ms). */
  timeoutMs?: number;
}

const NON_REFRESHABLE_AUTH_PREFIXES = [
  '/auth/login',
  '/auth/refresh',
  '/auth/register',
  '/auth/verify-email',
  '/auth/forgot-password',
  '/auth/reset-password',
];

/**
 * Joins `baseUrl` and `path` without duplicating a trailing `/api/v1` segment.
 */
export function resolveApiUrl(baseUrl: string, path: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  let normalizedPath = path.startsWith('/') ? path : `/${path}`;

  if (
    cleanBase.endsWith('/api/v1') &&
    (normalizedPath === '/api/v1' || normalizedPath.startsWith('/api/v1/'))
  ) {
    normalizedPath = normalizedPath.slice('/api/v1'.length) || '/';
  }

  return `${cleanBase}${normalizedPath}`;
}

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError')
  );
}

let inFlightRefresh: Promise<boolean> | null = null;

async function attemptTokenRefresh(baseUrl: string): Promise<boolean> {
  if (!baseUrl) return false;
  if (inFlightRefresh) return inFlightRefresh;

  inFlightRefresh = (async () => {
    try {
      const res = await fetch(resolveApiUrl(baseUrl, '/auth/refresh'), {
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
 * Typed frontend API boundary with:
 * - default `credentials: 'include'` for HttpOnly cookie sessions
 * - `AbortSignal` request cancellation support
 * - single-flight refresh-token rotation on 401 responses
 * - explicit `amrix:session-expired` event when refresh fails
 */
export async function apiRequest<TResponse>(
  path: string,
  init: ApiRequestOptions = {},
  allowRefresh = true
): Promise<TResponse> {
  const effectiveBaseUrl = (init.baseUrl ?? env.apiBaseUrl).replace(/\/+$/, '');
  if (!effectiveBaseUrl && !isApiConfigured()) {
    throw new ApiClientError(
      503,
      'Backend API base URL (VITE_API_BASE_URL) is not configured.',
      'API_NOT_CONFIGURED'
    );
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = resolveApiUrl(effectiveBaseUrl, normalizedPath);

  const isFormData =
    typeof FormData !== 'undefined' && init.body instanceof FormData;
  const headers = new Headers(init.headers);
  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const {
    baseUrl: _ignoredBaseUrl,
    timeoutMs = 20_000,
    signal: callerSignal,
    ...fetchInit
  } = init;

  const timeoutController = new AbortController();
  let timedOut = false;
  const onCallerAbort = () => {
    timeoutController.abort();
  };
  if (callerSignal) {
    if (callerSignal.aborted) {
      timeoutController.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }
  const timeoutId =
    timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          timeoutController.abort();
        }, timeoutMs)
      : undefined;

  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchInit,
      signal: timeoutController.signal,
      credentials: fetchInit.credentials ?? 'include',
      headers,
    });
  } catch (err) {
    if (timedOut) {
      throw new ApiClientError(
        408,
        'The request timed out. Please try again.',
        'REQUEST_TIMEOUT'
      );
    }
    if (isAbortError(err)) {
      throw err;
    }
    throw new ApiClientError(
      0,
      'Unable to reach the backend API. Please check your connection.',
      'NETWORK_ERROR'
    );
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }

  const canAttemptRefresh =
    response.status === 401 &&
    allowRefresh &&
    !callerSignal?.aborted &&
    !NON_REFRESHABLE_AUTH_PREFIXES.some((prefix) =>
      normalizedPath.startsWith(prefix)
    );

  if (canAttemptRefresh) {
    const refreshed = await attemptTokenRefresh(effectiveBaseUrl);
    if (refreshed) {
      return apiRequest<TResponse>(path, init, false);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('amrix:session-expired'));
    }
  }

  let rawText = '';
  try {
    rawText = await response.text();
  } catch (err) {
    if (isAbortError(err)) {
      throw err;
    }
    rawText = '';
  }

  let parsed: unknown = undefined;
  if (rawText.trim().length > 0) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      if (response.ok) {
        throw new ApiClientError(
          response.status,
          'Received malformed JSON response from server.',
          'INVALID_JSON'
        );
      }
    }
  }

  if (!response.ok) {
    let code = 'API_ERROR';
    let message = `API request failed with status ${response.status}`;
    let details: unknown;

    if (parsed && typeof parsed === 'object' && 'error' in parsed) {
      const errObj = (parsed as ApiErrorEnvelope).error;
      if (errObj?.code) code = errObj.code;
      if (errObj?.message) message = errObj.message;
      if (errObj?.details !== undefined) details = errObj.details;
    }

    throw new ApiClientError(response.status, message, code, details);
  }

  return parsed as TResponse;
}

/**
 * Unwraps the backend `{ success: true, data }` envelope while safely
 * passing through direct payloads if already unwrapped.
 */
export async function apiData<T>(
  path: string,
  init: ApiRequestOptions = {}
): Promise<T> {
  const payload = await apiRequest<ApiSuccessEnvelope<T> | T>(path, init);
  if (
    payload &&
    typeof payload === 'object' &&
    'success' in payload &&
    'data' in payload
  ) {
    return (payload as ApiSuccessEnvelope<T>).data;
  }
  return payload as T;
}
