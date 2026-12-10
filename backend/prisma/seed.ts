import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const ROLES = [
  { slug: 'guest', name: 'Guest', description: 'Unauthenticated public visitor' },
  { slug: 'customer', name: 'Customer', description: 'Authenticated B2C customer' },
  { slug: 'support-staff', name: 'Support Staff', description: 'Customer support agent' },
  { slug: 'project-manager', name: 'Project Manager', description: 'Manages assigned customer projects' },
  { slug: 'content-manager', name: 'Content Manager', description: 'Manages CMS pages, articles, and services' },
  { slug: 'administrator', name: 'Administrator', description: 'Platform operations administrator' },
  { slug: 'super-administrator', name: 'Super Administrator', description: 'Full platform & security administrator' },
];

const PERMISSIONS = [
  'content:read:public',
  'profile:manage:own',
  'inquiries:create',
  'projects:read:own',
  'projects:manage:assigned',
  'support:manage:tickets',
  'products:manage',
  'orders:manage',
  'subscriptions:manage',
  'cms:manage',
  'users:manage',
  'roles:manage',
  'permissions:manage',
  'finance:view',
  'settings:manage',
];

const DIVISIONS = [
  {
    slug: 'web-mobile',
    name: 'Web & Mobile Development',
    tagline: 'Websites, web apps and mobile apps.',
    description: 'Personal and portfolio websites, custom web apps, Android/iOS/cross-platform apps, PWAs, portals and platforms.',
    sortOrder: 1,
  },
  {
    slug: 'personal-software',
    name: 'Personal Software Solutions',
    tagline: 'Desktop software for personal productivity.',
    description: 'Desktop apps, personal management systems, productivity software and custom utilities.',
    sortOrder: 2,
  },
  {
    slug: 'automation',
    name: 'Automation Solutions',
    tagline: 'Workflows that run themselves.',
    description: 'Computer and workflow automation, file and data processing, app integrations, notifications and scheduling.',
    sortOrder: 3,
  },
  {
    slug: 'smart-home',
    name: 'Smart Home & Connected Living',
    tagline: 'Connected devices, one dashboard.',
    description: 'Home control apps, smart device integration, home automation and centralized dashboards.',
    sortOrder: 4,
  },
  {
    slug: 'ai-intelligent',
    name: 'AI & Intelligent Solutions',
    tagline: 'Intelligent assistants and AI-powered apps.',
    description: 'Personal AI assistants, AI-powered apps, intelligent productivity and AI integrations.',
    sortOrder: 5,
  },
];

async function main() {
  for (const key of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key },
    });
  }

  for (const role of ROLES) {
    await prisma.role.upsert({
      where: { slug: role.slug },
      update: { name: role.name, description: role.description },
      create: role,
    });
  }

  for (const div of DIVISIONS) {
    await prisma.division.upsert({
      where: { slug: div.slug },
      update: div,
      create: div,
    });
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
