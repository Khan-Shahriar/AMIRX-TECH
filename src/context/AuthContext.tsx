import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { isApiConfigured } from '../config/env';
import { apiRequest } from '../lib/apiClient';
import { AuthContext, type AuthUser } from './authContextValue';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(isApiConfigured);
  const apiReady = isApiConfigured();

  const refresh = useCallback(async () => {
    if (!apiReady) return;
    try {
      const res = await apiRequest<{ data: { user: AuthUser } }>('/auth/me', {
        credentials: 'include',
      });
      setUser(res.data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [apiReady]);

  useEffect(() => {
    if (!apiReady) return;
    let active = true;
    const onExpired = () => {
      if (active) setUser(null);
    };
    window.addEventListener('amrix:session-expired', onExpired);

    apiRequest<{ data: { user: AuthUser } }>('/auth/me', {
      credentials: 'include',
    })
      .then((res) => {
        if (active) setUser(res.data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      window.removeEventListener('amrix:session-expired', onExpired);
    };
  }, [apiReady]);

  const login = async (email: string, password: string) => {
    const res = await apiRequest<{ data: { user: AuthUser } }>('/auth/login', {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });
    setUser(res.data.user);
  };

  const register = async (fullName: string, email: string, password: string) => {
    await apiRequest('/auth/register', {
      method: 'POST',
      credentials: 'include',
      body: JSON.stringify({ fullName, email, password }),
    });
  };

  const logout = async () => {
    if (apiReady) {
      await apiRequest('/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, apiReady, login, register, logout, refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
}
