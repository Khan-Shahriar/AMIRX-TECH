import type { PrismaClient } from '@prisma/client';
import { hashPassword } from './password.util';

export interface BootstrapEnv {
  INITIAL_ADMIN_EMAIL?: string;
  INITIAL_ADMIN_PASSWORD?: string;
  INITIAL_ADMIN_NAME?: string;
}

export interface BootstrapResult {
  created: boolean;
  reason: 'not_configured' | 'already_exists' | 'created';
  userId?: string;
}

const REQUIRED_SUPER_ADMIN_PERMISSIONS = [
  'users:manage',
  'roles:manage',
  'permissions:manage',
  'settings:manage',
] as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateBootstrapPassword(password: string): void {
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  if (password.length < 12 || !hasUpper || !hasLower || !hasDigit || !hasSymbol) {
    throw new Error(
      'INITIAL_ADMIN_PASSWORD must be at least 12 characters and include uppercase, lowercase, numeric, and symbol characters'
    );
  }
}

/**
 * One-time, CLI/seed-only initial super-administrator bootstrap.
 * Never expose this function through a public HTTP endpoint.
 * Never logs credentials, password hashes, or bootstrap secrets.
 */
export async function bootstrapInitialSuperAdmin(
  prisma: PrismaClient,
  env: BootstrapEnv = process.env
): Promise<BootstrapResult> {
  const rawEmail = env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const rawPassword = env.INITIAL_ADMIN_PASSWORD;

  if (!rawEmail && !rawPassword) {
    return { created: false, reason: 'not_configured' };
  }

  if (!rawEmail || !rawPassword) {
    throw new Error(
      'Both INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD must be provided together'
    );
  }

  if (!EMAIL_PATTERN.test(rawEmail)) {
    throw new Error('INITIAL_ADMIN_EMAIL must be a valid email address');
  }

  validateBootstrapPassword(rawPassword);

  const fullName = env.INITIAL_ADMIN_NAME?.trim() || 'AMRIX Owner';
  const passwordHash = await hashPassword(rawPassword);

  return prisma.$transaction(async (tx) => {
    const activeSuperAdmins = await tx.userRole.count({
      where: {
        role: { slug: 'super-administrator' },
        user: { status: 'ACTIVE', emailVerified: true },
      },
    });

    if (activeSuperAdmins > 0) {
      return { created: false, reason: 'already_exists' as const };
    }

    const superRole = await tx.role.findUnique({
      where: { slug: 'super-administrator' },
      include: { permissions: { include: { permission: true } } },
    });

    if (!superRole) {
      throw new Error(
        'Required role "super-administrator" is missing. Seed roles and permissions first.'
      );
    }

    const rolePermKeys = new Set(
      superRole.permissions.map((rp) => rp.permission.key)
    );
    const missingPerms = REQUIRED_SUPER_ADMIN_PERMISSIONS.filter(
      (key) => !rolePermKeys.has(key)
    );
    if (missingPerms.length > 0) {
      throw new Error(
        `Role "super-administrator" is missing required permissions: ${missingPerms.join(', ')}`
      );
    }

    const existingUser = await tx.user.findUnique({
      where: { email: rawEmail },
      select: { id: true },
    });
    if (existingUser) {
      throw new Error(
        'Cannot bootstrap super-administrator: an account with INITIAL_ADMIN_EMAIL already exists'
      );
    }

    const createdUser = await tx.user.create({
      data: {
        email: rawEmail,
        emailVerified: true,
        status: 'ACTIVE',
        passwordHash,
        profile: { create: { fullName } },
        authAccounts: {
          create: { provider: 'EMAIL', providerAccountId: rawEmail },
        },
        roles: {
          create: { roleId: superRole.id },
        },
      },
      select: { id: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: createdUser.id,
        action: 'BOOTSTRAP_SUPER_ADMIN',
        targetType: 'User',
        targetId: createdUser.id,
      },
    });

    return { created: true, reason: 'created' as const, userId: createdUser.id };
  });
}
