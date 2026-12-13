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

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  roles: RoleSlug[];
  permissions: string[];
}

export const IS_PUBLIC_KEY = 'amrix_is_public';
export const ROLES_KEY = 'amrix_roles';
export const PERMISSIONS_KEY = 'amrix_permissions';
