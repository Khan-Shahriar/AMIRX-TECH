export type RoleSlug =
  | 'guest'
  | 'customer'
  | 'support-staff'
  | 'project-manager'
  | 'content-manager'
  | 'developer'
  | 'finance-manager'
  | 'administrator'
  | 'super-administrator';

export type PermissionKey =
  | 'content:read:public'
  | 'profile:manage:own'
  | 'inquiries:create'
  | 'projects:read:own'
  | 'projects:manage:assigned'
  | 'support:manage:tickets'
  | 'products:manage'
  | 'releases:manage'
  | 'orders:manage'
  | 'subscriptions:manage'
  | 'cms:manage'
  | 'users:manage'
  | 'roles:manage'
  | 'permissions:manage'
  | 'finance:view'
  | 'settings:manage';

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  roles: RoleSlug[];
  permissions: string[];
  sessionId?: string;
}

export const IS_PUBLIC_KEY = 'amrix_is_public';
export const ROLES_KEY = 'amrix_roles';
export const PERMISSIONS_KEY = 'amrix_permissions';
