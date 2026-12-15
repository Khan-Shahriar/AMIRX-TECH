import { env } from '../../config/env';
import { ApiClientError, apiData, resolveApiUrl } from '../apiClient';
import type {
  AuthUserSummary,
  OAuthProviders,
  ProfileUpdatePayload,
  RequestControlOptions,
  SessionRecord,
} from './types';

/**
 * Maps backend `ApiClientError` codes/statuses and unexpected errors to safe,
 * user-facing authentication messages without leaking stack traces or internals.
 */
export function formatAuthError(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    if (err.code === 'API_NOT_CONFIGURED') {
      return 'Authentication service is not configured in this environment.';
    }
    if (err.code === 'NETWORK_ERROR') {
      return 'Unable to reach the authentication server. Please check your connection.';
    }
    if (err.status === 429) {
      return 'Too many authentication attempts. Please wait a moment and try again.';
    }
    if (err.status >= 500) {
      return fallback;
    }
    if (err.message && err.message.trim().length > 0) {
      return err.message;
    }
  }
  if (err instanceof Error && err.name === 'AbortError') {
    return fallback;
  }
  return fallback;
}

export const authApi = {
  me: (options?: RequestControlOptions) =>
    apiData<{ user: AuthUserSummary }>('/auth/me', {
      signal: options?.signal,
    }),

  login: (
    email: string,
    password: string,
    options?: RequestControlOptions
  ) =>
    apiData<{ user: AuthUserSummary }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      signal: options?.signal,
    }),

  register: (
    fullName: string,
    email: string,
    password: string,
    options?: RequestControlOptions
  ) =>
    apiData<{ user?: AuthUserSummary; message?: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
      signal: options?.signal,
    }),

  logout: (options?: RequestControlOptions) =>
    apiData<{ loggedOut?: boolean }>('/auth/logout', {
      method: 'POST',
      signal: options?.signal,
    }),

  verifyEmail: (token: string, options?: RequestControlOptions) =>
    apiData<{ verified: boolean }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
      signal: options?.signal,
    }),

  forgotPassword: (email: string, options?: RequestControlOptions) =>
    apiData<{ accepted: boolean; message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
      signal: options?.signal,
    }),

  resetPassword: (
    token: string,
    newPassword: string,
    options?: RequestControlOptions
  ) =>
    apiData<{ reset: boolean }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
      signal: options?.signal,
    }),

  updateProfile: (
    payload: ProfileUpdatePayload,
    options?: RequestControlOptions
  ) =>
    apiData<Record<string, unknown>>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
      signal: options?.signal,
    }),

  listSessions: (options?: RequestControlOptions) =>
    apiData<SessionRecord[]>('/auth/sessions', {
      signal: options?.signal,
    }),

  revokeSession: (id: string, options?: RequestControlOptions) =>
    apiData<{ revoked: boolean }>(`/auth/sessions/${id}`, {
      method: 'DELETE',
      signal: options?.signal,
    }),

  getOAuthProviders: (options?: RequestControlOptions) =>
    apiData<OAuthProviders>('/auth/providers', {
      signal: options?.signal,
    }),

  getGoogleOAuthUrl: () =>
    resolveApiUrl(env.apiBaseUrl, '/auth/oauth/google'),

  getAppleOAuthUrl: () =>
    resolveApiUrl(env.apiBaseUrl, '/auth/oauth/apple'),
};
