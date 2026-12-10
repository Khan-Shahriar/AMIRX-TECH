import { createContext, useContext } from 'react';

export type RoleSlug =
  | 'guest'
  | 'customer'
  | 'support-staff'
  | 'project-manager'
  | 'content-manager'
  | 'administrator'
  | 'super-administrator';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  roles: RoleSlug[];
  permissions: string[];
}

export interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  apiReady: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
