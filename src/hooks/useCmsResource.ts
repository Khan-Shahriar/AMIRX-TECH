import { useCallback, useEffect, useRef, useState } from 'react';
import { isApiConfigured } from '../config/env';
import { ApiClientError } from '../lib/apiClient';

export type CmsLoader<T> = (signal: AbortSignal) => Promise<T>;

export interface CmsResourceState<T> {
  data: T;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError')
  );
}

function formatCmsError(err: unknown): string {
  if (err instanceof ApiClientError) {
    if (err.code === 'NETWORK_ERROR') {
      return 'Unable to reach the content service right now.';
    }
    if (err.status >= 500) {
      return 'Content is temporarily unavailable.';
    }
    if (err.message && err.message.trim().length > 0) {
      return err.message;
    }
  }
  return 'Unable to load content right now.';
}

/**
 * Pure async coordinator used by `useCmsResource` so unconfigured-API,
 * fallback, abort, and stale-request protections can be verified deterministically.
 */
export async function loadCmsResource<T>(params: {
  apiConfigured: boolean;
  loader: CmsLoader<T>;
  fallback: T;
  signal: AbortSignal;
  isCurrent: () => boolean;
  onSuccess: (value: T) => void;
  onError: (fallbackValue: T, message: string) => void;
}): Promise<void> {
  if (!params.apiConfigured) {
    if (params.isCurrent()) {
      params.onSuccess(params.fallback);
    }
    return;
  }

  try {
    const result = await params.loader(params.signal);
    if (params.signal.aborted || !params.isCurrent()) {
      return;
    }
    params.onSuccess(result);
  } catch (err) {
    if (isAbortError(err) || params.signal.aborted || !params.isCurrent()) {
      return;
    }
    params.onError(params.fallback, formatCmsError(err));
  }
}

/**
 * Generic, dependency-free hook for public CMS resources.
 * - Returns `fallback` immediately with no network request when `VITE_API_BASE_URL` is unset.
 * - Cancels in-flight requests via `AbortController` on unmount or reload.
 * - Ignores stale responses and falls back safely on error without crashing.
 */
export function useCmsResource<T>(
  loader: CmsLoader<T>,
  fallback: T
): CmsResourceState<T> {
  const apiReady = isApiConfigured();
  const [data, setData] = useState<T>(fallback);
  const [loading, setLoading] = useState<boolean>(apiReady);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const loaderRef = useRef(loader);
  const fallbackRef = useRef(fallback);
  const requestIdRef = useRef(0);

  useEffect(() => {
    loaderRef.current = loader;
    fallbackRef.current = fallback;
  }, [loader, fallback]);

  useEffect(() => {
    if (!apiReady) {
      return;
    }

    let active = true;
    const controller = new AbortController();
    requestIdRef.current += 1;
    const currentId = requestIdRef.current;

    void loadCmsResource({
      apiConfigured: apiReady,
      loader: (signal) => loaderRef.current(signal),
      fallback: fallbackRef.current,
      signal: controller.signal,
      isCurrent: () => active && currentId === requestIdRef.current,
      onSuccess: (value) => {
        setData(value);
        setError(null);
        setLoading(false);
      },
      onError: (fallbackValue, message) => {
        setData(fallbackValue);
        setError(message);
        setLoading(false);
      },
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [apiReady, reloadTick]);

  const reload = useCallback(() => {
    if (!apiReady) return;
    setError(null);
    setLoading(true);
    setReloadTick((tick) => tick + 1);
  }, [apiReady]);

  return { data, loading, error, reload };
}
