import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/modules/auth/password.util';

const prisma = new PrismaClient();

const PERMISSIONS = [
  'content:read:public',
  'profile:manage:own',
  'inquiries:create',
  'projects:read:own',
  'projects:manage:assigned',
  'support:manage:tickets',
  'products:manage',
  'releases:manage',
  'orders:manage',
  'subscriptions:manage',
  'cms:manage',
  'users:manage',
  'roles:manage',
  'permissions:manage',
  'finance:view',
  'settings:manage',
] as const;

const ROLES: {
  slug: string;
  name: string;
  description: string;
  permissions: string[];
}[] = [
  {
    slug: 'guest',
    name: 'Guest',
    description: 'Unauthenticated public visitor',
    permissions: ['content:read:public', 'inquiries:create'],
  },
  {
    slug: 'customer',
    name: 'Customer',
    description: 'Authenticated B2C customer',
    permissions: [
      'content:read:public',
      'profile:manage:own',
      'inquiries:create',
      'projects:read:own',
    ],
  },
  {
    slug: 'support-staff',
    name: 'Support Staff',
    description: 'Customer support agent',
    permissions: ['content:read:public', 'profile:manage:own', 'support:manage:tickets'],
  },
  {
    slug: 'project-manager',
    name: 'Project Manager',
    description: 'Manages assigned customer projects',
    permissions: ['content:read:public', 'profile:manage:own', 'projects:manage:assigned'],
  },
  {
    slug: 'content-manager',
    name: 'Content Manager',
    description: 'Manages CMS pages, articles, and services',
    permissions: ['content:read:public', 'profile:manage:own', 'cms:manage'],
  },
  {
    slug: 'developer',
    name: 'Developer',
    description: 'Manages software builds, releases, and technical operations',
    permissions: [
      'content:read:public',
      'profile:manage:own',
      'products:manage',
      'releases:manage',
    ],
  },
  {
    slug: 'finance-manager',
    name: 'Finance Manager',
    description: 'Views financial records, orders, and subscriptions',
    permissions: [
      'content:read:public',
      'profile:manage:own',
      'orders:manage',
      'subscriptions:manage',
      'finance:view',
    ],
  },
  {
    slug: 'administrator',
    name: 'Administrator',
    description: 'Platform operations administrator',
    permissions: [
      'content:read:public',
      'profile:manage:own',
      'inquiries:create',
      'projects:manage:assigned',
      'support:manage:tickets',
      'products:manage',
      'releases:manage',
      'orders:manage',
      'subscriptions:manage',
      'cms:manage',
      'users:manage',
    ],
  },
  {
    slug: 'super-administrator',
    name: 'Super Administrator',
    description: 'Full platform & security administrator',
    permissions: [...PERMISSIONS],
  },
];

const DIVISIONS = [
  {
    slug: 'web-mobile',
    name: 'Web & Mobile Development',
    tagline: 'Websites, web apps and mobile apps.',
    description:
      'Personal and portfolio websites, custom web apps, Android/iOS/cross-platform apps, PWAs, portals and platforms.',
    sortOrder: 1,
  },
  {
    slug: 'personal-software',
    name: 'Personal Software Solutions',
    tagline: 'Desktop software for personal productivity.',
    description:
      'Desktop apps, personal management systems, productivity software and custom utilities.',
    sortOrder: 2,
  },
  {
    slug: 'automation',
    name: 'Automation Solutions',
    tagline: 'Workflows that run themselves.',
    description:
      'Computer and workflow automation, file and data processing, app integrations, notifications and scheduling.',
    sortOrder: 3,
  },
  {
    slug: 'smart-home',
    name: 'Smart Home & Connected Living',
    tagline: 'Connected devices, one dashboard.',
    description:
      'Home control apps, smart device integration, home automation and centralized dashboards.',
    sortOrder: 4,
  },
  {
    slug: 'ai-intelligent',
    name: 'AI & Intelligent Solutions',
    tagline: 'Intelligent assistants and AI-powered apps.',
    description:
      'Personal AI assistants, AI-powered apps, intelligent productivity and AI integrations.',
    sortOrder: 5,
  },
];

async function main() {
  const permMap = new Map<string, string>();
  for (const key of PERMISSIONS) {
    const p = await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key },
    });
    permMap.set(key, p.id);
  }

  for (const roleDef of ROLES) {
    const role = await prisma.role.upsert({
      where: { slug: roleDef.slug },
      update: { name: roleDef.name, description: roleDef.description },
      create: {
        slug: roleDef.slug,
        name: roleDef.name,
        description: roleDef.description,
      },
    });

    for (const permKey of roleDef.permissions) {
      const permissionId = permMap.get(permKey);
      if (!permissionId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId } },
        update: {},
        create: { roleId: role.id, permissionId },
      });
    }
  }

  for (const div of DIVISIONS) {
    await prisma.division.upsert({
      where: { slug: div.slug },
      update: div,
      create: div,
    });
  }

  // Optional secure initial Super Admin provisioning via environment variables
  const adminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;
  if (adminEmail && adminPassword && adminPassword.length >= 12) {
    const superRole = await prisma.role.findUnique({
      where: { slug: 'super-administrator' },
    });
    const passwordHash = await hashPassword(adminPassword);
    const adminUser = await prisma.user.upsert({
      where: { email: adminEmail },
      update: { emailVerified: true, status: 'ACTIVE' },
      create: {
        email: adminEmail,
        emailVerified: true,
        status: 'ACTIVE',
        passwordHash,
        profile: { create: { fullName: 'AMRIX Owner' } },
        authAccounts: {
          create: { provider: 'EMAIL', providerAccountId: adminEmail },
        },
      },
    });
    if (superRole) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: adminUser.id, roleId: superRole.id } },
        update: {},
        create: { userId: adminUser.id, roleId: superRole.id },
      });
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    console.error('Seed failed:', err);
    await prisma.$disconnect();
    process.exit(1);
  });
