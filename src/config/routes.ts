/**
 * Typed route map preparing AMRIX Tech for multi-experience expansion
 * in Phase 2 (Architecture) and Phases 6–8 (Public Pages, Customer Portal, Admin).
 *
 * Kept dependency-free in Phase 1 while the public homepage operates as a single page.
 */
export const APP_ROUTES = {
  public: {
    home: '/',
    about: '/about',
    divisions: '/divisions',
    services: '/services',
    products: '/products',
    insights: '/insights',
    insightArticle: '/insights/:slug',
    contact: '/contact',
  },
  portal: {
    root: '/portal',
    projects: '/portal/projects',
    products: '/portal/products',
    support: '/portal/support',
    settings: '/portal/settings',
  },
  admin: {
    root: '/admin',
    users: '/admin/users',
    inquiries: '/admin/inquiries',
    projects: '/admin/projects',
    cms: '/admin/cms',
  },
} as const;
