export type AdminTab =
  | 'overview'
  | 'inquiries'
  | 'projects'
  | 'tickets'
  | 'commerce'
  | 'cms'
  | 'users'
  | 'audit';

export interface AdminTabDefinition {
  id: AdminTab;
  label: string;
  allowedRoles: readonly string[];
}

export const ADMIN_TABS: readonly AdminTabDefinition[] = [
  {
    id: 'overview',
    label: 'Overview',
    allowedRoles: ['administrator', 'super-administrator'],
  },
  {
    id: 'inquiries',
    label: 'Inquiries',
    allowedRoles: ['project-manager', 'administrator', 'super-administrator'],
  },
  {
    id: 'projects',
    label: 'Projects',
    allowedRoles: ['project-manager', 'administrator', 'super-administrator'],
  },
  {
    id: 'tickets',
    label: 'Support Tickets',
    allowedRoles: ['support-staff', 'administrator', 'super-administrator'],
  },
  {
    id: 'commerce',
    label: 'Orders & Releases',
    allowedRoles: ['administrator', 'super-administrator'],
  },
  {
    id: 'cms',
    label: 'CMS',
    allowedRoles: ['content-manager', 'administrator', 'super-administrator'],
  },
  {
    id: 'users',
    label: 'Users',
    allowedRoles: ['administrator', 'super-administrator'],
  },
  {
    id: 'audit',
    label: 'Audit Logs',
    allowedRoles: ['super-administrator'],
  },
];

export function hasAdminTabAccess(
  roles: readonly string[] | undefined,
  tab: AdminTab
): boolean {
  if (!roles || roles.length === 0) return false;
  if (roles.includes('super-administrator')) return true;
  const def = ADMIN_TABS.find((item) => item.id === tab);
  if (!def) return false;
  return def.allowedRoles.some((role) => roles.includes(role));
}

export function getAuthorizedAdminTabs(
  roles: readonly string[] | undefined
): AdminTabDefinition[] {
  if (!roles || roles.length === 0) return [];
  if (roles.includes('super-administrator')) return [...ADMIN_TABS];
  return ADMIN_TABS.filter((def) =>
    def.allowedRoles.some((role) => roles.includes(role))
  );
}
