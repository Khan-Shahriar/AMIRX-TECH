import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { isApiConfigured } from '../config/env';
import { authApi } from '../lib/api/authApi';
import { AuthContext, type AuthUser } from './authContextValue';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(isApiConfigured);
  const apiReady = isApiConfigured();
  const inFlightMeRef = useRef<Promise<AuthUser | null> | null>(null);
  const authGenerationRef = useRef(0);

  const loadCurrentUser = useCallback(
    async (signal?: AbortSignal): Promise<AuthUser | null> => {
      if (!apiReady) return null;
      if (inFlightMeRef.current) return inFlightMeRef.current;

      const request = authApi
        .me({ signal })
        .then((data) => (data?.user as AuthUser | undefined) ?? null)
        .finally(() => {
          if (inFlightMeRef.current === request) {
            inFlightMeRef.current = null;
          }
        });

      inFlightMeRef.current = request;
      return request;
    },
    [apiReady]
  );

  const refresh = useCallback(async () => {
    if (!apiReady) {
      setUser(null);
      setLoading(false);
      return;
    }
    const gen = authGenerationRef.current;
    try {
      const current = await loadCurrentUser();
      if (gen === authGenerationRef.current) {
        setUser(current);
      }
    } catch {
      if (gen === authGenerationRef.current) {
        setUser(null);
      }
    } finally {
      if (gen === authGenerationRef.current) {
        setLoading(false);
      }
    }
  }, [apiReady, loadCurrentUser]);

  useEffect(() => {
    if (!apiReady) {
      return;
    }

    let active = true;
    const controller = new AbortController();
    const gen = authGenerationRef.current;
    const onExpired = () => {
      authGenerationRef.current += 1;
      inFlightMeRef.current = null;
      if (active) {
        setUser(null);
        setLoading(false);
      }
    };
    window.addEventListener('amrix:session-expired', onExpired);

    loadCurrentUser(controller.signal)
      .then((current) => {
        if (active && gen === authGenerationRef.current) {
          setUser(current);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (active && gen === authGenerationRef.current) {
          setUser(null);
        }
      })
      .finally(() => {
        if (active && gen === authGenerationRef.current) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
      window.removeEventListener('amrix:session-expired', onExpired);
    };
  }, [apiReady, loadCurrentUser]);

  const login = async (email: string, password: string) => {
    const data = await authApi.login(email, password);
    authGenerationRef.current += 1;
    inFlightMeRef.current = null;
    setUser((data?.user as AuthUser | undefined) ?? null);
  };

  const register = async (
    fullName: string,
    email: string,
    password: string
  ) => {
    await authApi.register(fullName, email, password);
  };

  const logout = async () => {
    authGenerationRef.current += 1;
    inFlightMeRef.current = null;
    setUser(null);
    if (apiReady) {
      try {
        await authApi.logout();
      } catch {
        // Local auth state is already cleared even if server logout fails.
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, apiReady, login, register, logout, refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
}
