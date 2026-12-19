import 'reflect-metadata';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import * as jwt from 'jsonwebtoken';
import { loadEnv } from '../src/config/env';
import { resolvePagination } from '../src/common/dto/pagination.dto';
import { GlobalHttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { AdminController } from '../src/modules/admin/admin.controller';
import { AuthRbacGuard } from '../src/modules/auth/auth.guard';
import { AuthService } from '../src/modules/auth/auth.service';
import { bootstrapInitialSuperAdmin } from '../src/modules/auth/bootstrap-super-admin';
import { CmsController } from '../src/modules/cms/cms.controller';
import { CommerceController } from '../src/modules/commerce/commerce.controller';
import { HealthController } from '../src/modules/health/health.controller';
import { InquiriesController } from '../src/modules/inquiries/inquiries.controller';
import { LicensingController } from '../src/modules/licensing/licensing.controller';
import { ProjectsController } from '../src/modules/projects/projects.controller';
import { PERMISSIONS_KEY } from '../src/modules/rbac/rbac.types';
import { SupportController } from '../src/modules/support/support.controller';

test('Step 10.1: @RequirePermissions metadata is applied to sensitive routes', () => {
  const reflector = new Reflector();
  const checks: [object, string, string[]][] = [
    [AdminController.prototype, 'getOverview', ['users:manage']],
    [AdminController.prototype, 'listUsers', ['users:manage']],
    [AdminController.prototype, 'updateUserStatus', ['users:manage']],
    [AdminController.prototype, 'updateUserRoles', ['roles:manage']],
    [AdminController.prototype, 'listAuditLogs', ['settings:manage']],
    [AdminController.prototype, 'updateSetting', ['settings:manage']],
    [CmsController.prototype, 'createArticle', ['cms:manage']],
    [CmsController.prototype, 'publishArticle', ['cms:manage']],
    [CmsController.prototype, 'createProduct', ['products:manage']],
    [CommerceController.prototype, 'listAllOrders', ['orders:manage']],
    [InquiriesController.prototype, 'listAllInquiries', ['projects:manage:assigned']],
    [InquiriesController.prototype, 'createQuotation', ['projects:manage:assigned']],
    [LicensingController.prototype, 'createRelease', ['releases:manage']],
    [LicensingController.prototype, 'revokeRelease', ['releases:manage']],
    [ProjectsController.prototype, 'listCustomerProjects', ['projects:read:own']],
    [ProjectsController.prototype, 'listManagedOrAllProjects', ['projects:manage:assigned']],
    [ProjectsController.prototype, 'updateProject', ['projects:manage:assigned']],
    [ProjectsController.prototype, 'addUpdate', ['projects:manage:assigned']],
    [SupportController.prototype, 'listAllTickets', ['support:manage:tickets']],
    [SupportController.prototype, 'updateStatus', ['support:manage:tickets']],
  ];

  for (const [proto, methodName, expected] of checks) {
    const handler = (proto as Record<string, unknown>)[methodName];
    const perms = reflector.get<string[]>(PERMISSIONS_KEY, handler as never);
    assert.deepEqual(perms, expected, `Missing @RequirePermissions on ${methodName}`);
  }
});

test('Step 10.1: AuthRbacGuard enforces @RequirePermissions and rejects revoked session IDs', async () => {
  const env = loadEnv();
  const token = jwt.sign(
    {
      sub: 'user-1',
      email: 'u1@amrixtech.com',
      fullName: 'User One',
      roles: ['content-manager'],
      permissions: ['cms:manage'],
      sid: 'sess-active',
    },
    env.AUTH_JWT_SECRET,
    { expiresIn: 300 }
  );

  const permReflector = {
    getAllAndOverride: (key: string) => {
      if (key === 'amrix_is_public') return false;
      if (key === 'amrix_permissions') return ['orders:manage'];
      return undefined;
    },
  } as unknown as Reflector;

  const activeDb = {
    user: {
      findUnique: async () => ({
        id: 'user-1',
        email: 'u1@amrixtech.com',
        emailVerified: true,
        status: 'ACTIVE',
        profile: { fullName: 'User One' },
        roles: [
          {
            role: {
              slug: 'content-manager',
              permissions: [{ permission: { key: 'cms:manage' } }],
            },
          },
        ],
        sessions: [{ id: 'sess-active' }],
      }),
    },
  };

  const ctx = {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({
        headers: { authorization: `Bearer ${token}` },
      }),
    }),
  } as never;

  // Missing required permission -> 403 Forbidden
  const guard = new AuthRbacGuard(permReflector, activeDb as never);
  await assert.rejects(() => guard.canActivate(ctx), ForbiddenException);

  // Revoked session (empty sessions array) -> 401 Unauthorized even with valid unexpired JWT
  const revokedDb = {
    user: {
      findUnique: async () => ({
        id: 'user-1',
        email: 'u1@amrixtech.com',
        emailVerified: true,
        status: 'ACTIVE',
        profile: { fullName: 'User One' },
        roles: [
          {
            role: {
              slug: 'content-manager',
              permissions: [{ permission: { key: 'cms:manage' } }],
            },
          },
        ],
        sessions: [],
      }),
    },
  };
  const revokedGuard = new AuthRbacGuard(permReflector, revokedDb as never);
  await assert.rejects(() => revokedGuard.canActivate(ctx), UnauthorizedException);
});

test('Step 10.1: AdminController blocks self-suspend, cross-tier suspend, unknown roles, and last super-admin removal', async () => {
  const mockPrisma = {
    user: {
      findUnique: async ({ where }: { where: { id: string } }) => {
        if (where.id === 'sa-1') {
          return {
            id: 'sa-1',
            roles: [{ role: { slug: 'super-administrator' } }],
          };
        }
        return null;
      },
      update: async () => ({ id: 'u1', status: 'SUSPENDED' }),
    },
    role: {
      findMany: async () => [{ id: 'r1', slug: 'customer' }],
    },
    userRole: {
      count: async () => 0,
      deleteMany: async () => ({}),
      createMany: async () => ({}),
    },
    session: { deleteMany: async () => ({}) },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma),
  };

  const controller = new AdminController(
    mockPrisma as never,
    { log: async () => {} } as never
  );

  // Self-suspension blocked
  await assert.rejects(
    () =>
      controller.updateUserStatus(
        { id: 'admin-1', email: 'a@x.com', fullName: 'A', roles: ['administrator'], permissions: ['users:manage'] },
        'admin-1',
        { status: 'SUSPENDED' }
      ),
    BadRequestException
  );

  // Administrator cannot suspend super-administrator
  await assert.rejects(
    () =>
      controller.updateUserStatus(
        { id: 'admin-1', email: 'a@x.com', fullName: 'A', roles: ['administrator'], permissions: ['users:manage'] },
        'sa-1',
        { status: 'SUSPENDED' }
      ),
    ForbiddenException
  );

  // Unknown role slug rejected (requests 2 slugs, DB returns 1)
  await assert.rejects(
    () =>
      controller.updateUserRoles(
        { id: 'sa-1', email: 's@x.com', fullName: 'S', roles: ['super-administrator'], permissions: ['roles:manage'] },
        'sa-1',
        { roleSlugs: ['customer', 'does-not-exist'] }
      ),
    BadRequestException
  );

  // Removing last active super-administrator rejected
  await assert.rejects(
    () =>
      controller.updateUserRoles(
        { id: 'sa-1', email: 's@x.com', fullName: 'S', roles: ['super-administrator'], permissions: ['roles:manage'] },
        'sa-1',
        { roleSlugs: ['customer'] }
      ),
    BadRequestException
  );
});

test('Step 10.3: verifyEmail and resetPassword prevent concurrent TOCTOU reuse', async () => {
  let emailUsed = false;
  let resetUsed = false;

  const mockPrisma = {
    verificationToken: {
      findUnique: async ({ where }: { where: { tokenHash: string } }) => ({
        id: 'vt-1',
        email: 'u1@amrixtech.com',
        purpose: where.tokenHash ? 'EMAIL_VERIFY' : 'EMAIL_VERIFY',
        usedAt: emailUsed ? new Date() : null,
        expiresAt: new Date(Date.now() + 60_000),
      }),
      updateMany: async ({ where }: { where: { purpose: string } }) => {
        if (where.purpose === 'EMAIL_VERIFY') {
          if (emailUsed) return { count: 0 };
          emailUsed = true;
          return { count: 1 };
        }
        if (resetUsed) return { count: 0 };
        resetUsed = true;
        return { count: 1 };
      },
    },
    user: { update: async () => ({ id: 'u1' }) },
    session: { deleteMany: async () => ({ count: 1 }) },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma),
  };

  const service = new AuthService(
    mockPrisma as never,
    { log: async () => {} } as never,
    {} as never
  );

  const [v1, v2] = await Promise.allSettled([
    service.verifyEmail({ token: 'tok-email' }),
    service.verifyEmail({ token: 'tok-email' }),
  ]);
  assert.equal([v1, v2].filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal([v1, v2].filter((r) => r.status === 'rejected').length, 1);

  mockPrisma.verificationToken.findUnique = async () => ({
    id: 'vt-2',
    email: 'u1@amrixtech.com',
    purpose: 'PASSWORD_RESET',
    usedAt: resetUsed ? new Date() : null,
    expiresAt: new Date(Date.now() + 60_000),
  });

  const [r1, r2] = await Promise.allSettled([
    service.resetPassword({ token: 'tok-reset', newPassword: 'NewPassword#2026' }),
    service.resetPassword({ token: 'tok-reset', newPassword: 'NewPassword#2026' }),
  ]);
  assert.equal([r1, r2].filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal([r1, r2].filter((r) => r.status === 'rejected').length, 1);
});

test('Step 10.4: GlobalHttpExceptionFilter maps Prisma P2002/P2025/P2003 safely', () => {
  const filter = new GlobalHttpExceptionFilter();
  const cases: [string, number, string][] = [
    ['P2002', HttpStatus.CONFLICT, 'CONFLICT'],
    ['P2025', HttpStatus.NOT_FOUND, 'NOT_FOUND'],
    ['P2003', HttpStatus.BAD_REQUEST, 'INVALID_REFERENCE'],
  ];

  for (const [prismaCode, expectedStatus, expectedCode] of cases) {
    let statusSent = 0;
    let bodySent: { error?: { code?: string; message?: string } } = {};
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({
          status: (s: number) => {
            statusSent = s;
            return {
              send: (b: typeof bodySent) => {
                bodySent = b;
              },
            };
          },
        }),
      }),
    } as never;

    const err = new Prisma.PrismaClientKnownRequestError(
      'INTERNAL SQL TABLE LEAK SECRET',
      { code: prismaCode, clientVersion: '6.5.0' }
    );
    filter.catch(err, host);

    assert.equal(statusSent, expectedStatus);
    assert.equal(bodySent.error?.code, expectedCode);
    assert.equal(
      bodySent.error?.message?.includes('INTERNAL SQL'),
      false,
      'Must never leak raw Prisma error message'
    );
  }
});

test('Step 10.4: acceptQuotation prevents replay, getSignedDownloadUrl checks expiresAt, createSandboxOrder aggregates duplicates, pagination clamps, and health/ready returns 503', async () => {
  // 1. acceptQuotation replay protection
  let status = 'SENT';
  let createdProjects = 0;
  const inqPrisma = {
    quotation: {
      findUnique: async () => ({
        id: 'q1',
        inquiryId: 'inq1',
        status,
        validUntil: new Date(Date.now() + 60_000),
        inquiry: { userId: 'cust-1', serviceTitle: 'Proj', summary: 'Sum' },
      }),
      updateMany: async () => {
        if (status !== 'SENT') return { count: 0 };
        status = 'ACCEPTED';
        return { count: 1 };
      },
    },
    inquiry: { update: async () => ({}) },
    project: {
      create: async () => {
        createdProjects += 1;
        return { id: `p-${createdProjects}` };
      },
    },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(inqPrisma),
  };
  const inqController = new InquiriesController(
    inqPrisma as never,
    { log: async () => {} } as never
  );
  const custUser = {
    id: 'cust-1',
    email: 'c@x.com',
    fullName: 'C1',
    roles: ['customer' as const],
    permissions: [],
  };
  await inqController.acceptQuotation(custUser, 'q1');
  assert.equal(createdProjects, 1);
  await assert.rejects(
    () => inqController.acceptQuotation(custUser, 'q1'),
    ConflictException
  );
  assert.equal(createdProjects, 1);

  // 2. getSignedDownloadUrl checks expiresAt filter
  let capturedLicenseWhere: Record<string, unknown> | undefined;
  const licController = new LicensingController(
    {
      softwareRelease: {
        findUnique: async () => ({
          id: 'rel-1',
          productId: 'prod-1',
          isRevoked: false,
        }),
      },
      license: {
        findFirst: async ({ where }: { where: Record<string, unknown> }) => {
          capturedLicenseWhere = where;
          return null;
        },
      },
    } as never,
    { log: async () => {} } as never
  );
  await assert.rejects(
    () => licController.getSignedDownloadUrl(custUser, 'rel-1'),
    ForbiddenException
  );
  assert.ok(Array.isArray(capturedLicenseWhere?.OR), 'expiresAt OR filter must be applied');

  // 3. createSandboxOrder aggregates duplicate productId lines
  let savedOrderData: { totalCents: number; items: { create: { productId: string; quantity: number }[] } } | undefined;
  const commerceController = new CommerceController({
    product: {
      findMany: async () => [{ id: 'prod-1', priceCents: 1000 }],
    },
    order: {
      create: async ({ data }: { data: typeof savedOrderData }) => {
        savedOrderData = data;
        return data;
      },
    },
  } as never);
  await commerceController.createSandboxOrder(custUser, {
    items: [
      { productId: 'prod-1', quantity: 2 },
      { productId: 'prod-1', quantity: 3 },
    ],
  });
  assert.equal(savedOrderData?.totalCents, 5000);
  assert.equal(savedOrderData?.items.create.length, 1);
  assert.equal(savedOrderData?.items.create[0].quantity, 5);

  // 4. Pagination clamps max to 100 and defaults to 50
  assert.deepEqual(resolvePagination(), { skip: 0, take: 50 });
  assert.deepEqual(resolvePagination({ page: 2, limit: 500 }), { skip: 100, take: 100 });

  // 5. Health readiness returns HTTP 503 when DB fails
  let readyStatus = 200;
  const health = new HealthController({
    $queryRaw: async () => {
      throw new Error('DB down');
    },
  } as never);
  const readyRes = await health.getReadiness({
    status: (s: number) => {
      readyStatus = s;
    },
  } as never);
  assert.equal(readyStatus, HttpStatus.SERVICE_UNAVAILABLE);
  assert.equal(readyRes.status, 'degraded');
});

test('Step 10.5: bootstrapInitialSuperAdmin enforces one-time, validation, and atomic creation', async () => {
  const emptyResult = await bootstrapInitialSuperAdmin({} as never, {});
  assert.deepEqual(emptyResult, { created: false, reason: 'not_configured' });

  await assert.rejects(
    () => bootstrapInitialSuperAdmin({} as never, { INITIAL_ADMIN_EMAIL: 'owner@amrixtech.com' }),
    /provided together/
  );

  await assert.rejects(
    () =>
      bootstrapInitialSuperAdmin({} as never, {
        INITIAL_ADMIN_EMAIL: 'owner@amrixtech.com',
        INITIAL_ADMIN_PASSWORD: 'short',
      }),
    /at least 12 characters/
  );

  // Already exists -> skips without creating
  const alreadyPrisma = {
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        userRole: { count: async () => 1 },
      }),
  };
  const skipped = await bootstrapInitialSuperAdmin(alreadyPrisma as never, {
    INITIAL_ADMIN_EMAIL: 'owner@amrixtech.com',
    INITIAL_ADMIN_PASSWORD: 'StrongPassword#2026',
  });
  assert.deepEqual(skipped, { created: false, reason: 'already_exists' });

  // Valid creation when 0 active super-admins exist
  let auditCreated = false;
  const freshPrisma = {
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        userRole: { count: async () => 0 },
        role: {
          findUnique: async () => ({
            id: 'role-sa',
            permissions: [
              { permission: { key: 'users:manage' } },
              { permission: { key: 'roles:manage' } },
              { permission: { key: 'permissions:manage' } },
              { permission: { key: 'settings:manage' } },
            ],
          }),
        },
        user: {
          findUnique: async () => null,
          create: async () => ({ id: 'owner-1' }),
        },
        auditLog: {
          create: async () => {
            auditCreated = true;
            return {};
          },
        },
      }),
  };
  const created = await bootstrapInitialSuperAdmin(freshPrisma as never, {
    INITIAL_ADMIN_EMAIL: 'owner@amrixtech.com',
    INITIAL_ADMIN_PASSWORD: 'StrongPassword#2026',
  });
  assert.deepEqual(created, { created: true, reason: 'created', userId: 'owner-1' });
  assert.equal(auditCreated, true);
});
