import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import * as jwt from 'jsonwebtoken';
import { loadEnv } from '../src/config/env';
import { AuthRbacGuard } from '../src/modules/auth/auth.guard';
import { CommerceController } from '../src/modules/commerce/commerce.controller';
import { InquiriesController } from '../src/modules/inquiries/inquiries.controller';
import { LicensingController } from '../src/modules/licensing/licensing.controller';
import { ProjectsController } from '../src/modules/projects/projects.controller';
import { SupportController } from '../src/modules/support/support.controller';

test('AuthRbacGuard enforces roles, permissions, and active DB status', async () => {
  const env = loadEnv();
  const token = jwt.sign(
    {
      sub: 'pm-1',
      email: 'pm@amrixtech.com',
      fullName: 'PM',
      roles: ['project-manager'],
      permissions: ['projects:manage:assigned'],
    },
    env.AUTH_JWT_SECRET,
    { expiresIn: 300 }
  );

  const mockReflector = {
    getAllAndOverride: (key: string) => {
      if (key === 'amrix_is_public') return false;
      if (key === 'amrix_roles') return ['administrator'];
      return undefined;
    },
  } as unknown as Reflector;

  const activeDb = {
    user: {
      findUnique: async () => ({
        id: 'pm-1',
        email: 'pm@amrixtech.com',
        emailVerified: true,
        status: 'ACTIVE',
        profile: { fullName: 'PM' },
        roles: [
          {
            role: {
              slug: 'project-manager',
              permissions: [{ permission: { key: 'projects:manage:assigned' } }],
            },
          },
        ],
      }),
    },
  };

  const guard = new AuthRbacGuard(mockReflector, activeDb as never);
  const ctx = {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({
        headers: { authorization: `Bearer ${token}` },
      }),
    }),
  } as never;

  // PM rejected on administrator-only endpoint
  await assert.rejects(() => guard.canActivate(ctx), ForbiddenException);

  // Suspended account rejected even with valid unexpired JWT
  const suspendedGuard = new AuthRbacGuard(mockReflector, {
    user: {
      findUnique: async () => ({
        id: 'pm-1',
        status: 'SUSPENDED',
        emailVerified: true,
        roles: [],
      }),
    },
  } as never);
  await assert.rejects(
    () => suspendedGuard.canActivate(ctx),
    UnauthorizedException
  );
});

test('ProjectsController enforces customer ownership and PM assignment restriction', async () => {
  const mockPrisma = {
    project: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        where.id === 'p1'
          ? { id: 'p1', customerId: 'cust-1', managerId: 'pm-1' }
          : null,
      update: async () => ({ id: 'p1', progress: 50 }),
    },
  };

  const controller = new ProjectsController(
    mockPrisma as never,
    { log: async () => {} } as never
  );

  // Other customer cannot view cust-1 project
  await assert.rejects(
    () =>
      controller.getProjectById(
        { id: 'cust-2', email: 'c2@x.com', fullName: 'C2', roles: ['customer'], permissions: [] },
        'p1'
      ),
    ForbiddenException
  );

  // Unassigned PM cannot update pm-1 project
  await assert.rejects(
    () =>
      controller.updateProject(
        { id: 'pm-2', email: 'pm2@x.com', fullName: 'PM2', roles: ['project-manager'], permissions: [] },
        'p1',
        { progress: 50 }
      ),
    ForbiddenException
  );

  // Assigned PM can update
  const updated = await controller.updateProject(
    { id: 'pm-1', email: 'pm1@x.com', fullName: 'PM1', roles: ['project-manager'], permissions: [] },
    'p1',
    { progress: 50 }
  );
  assert.equal(updated.progress, 50);
});

test('Inquiries, Support, and Licensing enforce customer ownership', async () => {
  const inquiryPrisma = {
    quotation: {
      findUnique: async () => ({
        id: 'q1',
        status: 'SENT',
        inquiry: { userId: 'cust-1' },
      }),
    },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(inquiryPrisma),
  };
  const inquiries = new InquiriesController(
    inquiryPrisma as never,
    { log: async () => {} } as never
  );
  await assert.rejects(
    () =>
      inquiries.acceptQuotation(
        { id: 'cust-2', email: 'c2@x.com', fullName: 'C2', roles: ['customer'], permissions: [] },
        'q1'
      ),
    ForbiddenException
  );

  const support = new SupportController({
    supportTicket: {
      findUnique: async () => ({ id: 't1', customerId: 'cust-1' }),
    },
  } as never);
  await assert.rejects(
    () =>
      support.replyTicket(
        { id: 'cust-2', email: 'c2@x.com', fullName: 'C2', roles: ['customer'], permissions: [] },
        't1',
        { body: 'Unauthorized reply' }
      ),
    ForbiddenException
  );

  const licensing = new LicensingController(
    {
      softwareRelease: {
        findUnique: async () => ({
          id: 'rel-1',
          productId: 'prod-1',
          isRevoked: false,
        }),
      },
      license: { findFirst: async () => null },
    } as never,
    { log: async () => {} } as never
  );
  await assert.rejects(
    () =>
      licensing.getSignedDownloadUrl(
        { id: 'cust-2', email: 'c2@x.com', fullName: 'C2', roles: ['customer'], permissions: [] },
        'rel-1'
      ),
    ForbiddenException
  );
});

test('CommerceController verifies webhook HMAC signature and deduplicates duplicate events', async () => {
  const env = loadEnv();
  const seenEvents = new Set<string>();
  const mockPrisma = {
    payment: {
      findUnique: async ({ where }: { where: { providerEventId: string } }) =>
        seenEvents.has(where.providerEventId) ? { id: 'pay-1' } : null,
      create: async ({ data }: { data: { providerEventId: string } }) => {
        seenEvents.add(data.providerEventId);
        return { id: 'pay-1' };
      },
    },
    order: {
      findUnique: async () => ({
        id: 'ord-1',
        customerId: 'cust-1',
        totalCents: 1900,
        currency: 'USD',
        items: [{ productId: 'prod-1', quantity: 1 }],
      }),
      update: async () => ({}),
    },
    invoice: { create: async () => ({}) },
    license: { create: async () => ({}) },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma),
  };

  const controller = new CommerceController(mockPrisma as never);
  const payload = { eventId: 'evt-1', orderId: 'ord-1', status: 'paid' as const };
  const rawBody = Buffer.from(JSON.stringify(payload), 'utf8');
  const timestamp = String(Math.floor(Date.now() / 1000));
  const validSig = createHmac('sha256', env.PAYMENT_WEBHOOK_SECRET)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest('hex');

  // Invalid signature rejected
  await assert.rejects(
    () =>
      controller.handleWebhook(
        '0'.repeat(validSig.length),
        timestamp,
        { rawBody } as never,
        payload
      ),
    UnauthorizedException
  );

  // First valid webhook processed
  const first = await controller.handleWebhook(
    validSig,
    timestamp,
    { rawBody } as never,
    payload
  );
  assert.deepEqual(first, { processed: true });

  // Duplicate event deduplicated
  const second = await controller.handleWebhook(
    validSig,
    timestamp,
    { rawBody } as never,
    payload
  );
  assert.deepEqual(second, { deduplicated: true });
});
