import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { type RoleSlug, useAuth } from '../context/authContextValue';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: RoleSlug[];
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-600">
        Verifying session…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const isAllowed =
      user.roles.includes('super-administrator') ||
      allowedRoles.some((role) => user.roles.includes(role));
    if (!isAllowed) {
      return <Navigate to="/portal" replace />;
    }
  }

  return <>{children}</>;
}
