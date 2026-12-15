import 'reflect-metadata';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import {
  BadRequestException,
  Module,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { loadEnv } from '../src/config/env';
import { CommerceController } from '../src/modules/commerce/commerce.controller';
import { PrismaService } from '../src/prisma/prisma.service';

function signWebhook(secret: string, timestamp: string, rawBody: Buffer | string) {
  return createHmac('sha256', secret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest('hex');
}

test('CommerceController webhook rejects missing rawBody, stale/invalid timestamps, and enforces raw-byte HMAC', async () => {
  const env = loadEnv();
  const seenEvents = new Set<string>();
  const createdInvoices: unknown[] = [];
  const createdLicenses: unknown[] = [];
  let orderStatus = 'PENDING';

  const mockPrisma = {
    payment: {
      findUnique: async ({ where }: { where: { providerEventId: string } }) =>
        seenEvents.has(where.providerEventId) ? { id: 'pay-1' } : null,
      create: async ({ data }: { data: { providerEventId: string } }) => {
        if (seenEvents.has(data.providerEventId)) {
          const dupErr = Object.assign(new Error('Unique constraint failed'), {
            code: 'P2002',
          });
          throw dupErr;
        }
        seenEvents.add(data.providerEventId);
        return { id: 'pay-1' };
      },
    },
    order: {
      findUnique: async () => ({
        id: 'ord-raw-1',
        customerId: 'cust-1',
        totalCents: 2900,
        currency: 'USD',
        items: [{ productId: 'prod-1', quantity: 1 }],
      }),
      update: async ({ data }: { data: { status: string } }) => {
        orderStatus = data.status;
        return { status: orderStatus };
      },
    },
    invoice: {
      create: async (args: unknown) => {
        createdInvoices.push(args);
        return {};
      },
    },
    license: {
      create: async (args: unknown) => {
        createdLicenses.push(args);
        return {};
      },
    },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma),
  };

  const controller = new CommerceController(mockPrisma as never);
  const dto = { eventId: 'evt-raw-1', orderId: 'ord-raw-1', status: 'paid' as const };
  const nowSec = Math.floor(Date.now() / 1000);
  const ts = String(nowSec);
  const rawCompact = Buffer.from(JSON.stringify(dto), 'utf8');
  const rawPretty = Buffer.from(JSON.stringify(dto, null, 2), 'utf8');
  const sigCompact = signWebhook(env.PAYMENT_WEBHOOK_SECRET, ts, rawCompact);

  // Missing rawBody rejected safely
  await assert.rejects(
    () => controller.handleWebhook(sigCompact, ts, {} as never, dto),
    BadRequestException
  );

  // Invalid / non-numeric timestamp rejected
  await assert.rejects(
    () =>
      controller.handleWebhook(
        sigCompact,
        'not-a-timestamp',
        { rawBody: rawCompact } as never,
        dto
      ),
    UnauthorizedException
  );

  // Stale timestamp (> 300s skew) rejected
  const staleTs = String(nowSec - 301);
  const staleSig = signWebhook(env.PAYMENT_WEBHOOK_SECRET, staleTs, rawCompact);
  await assert.rejects(
    () =>
      controller.handleWebhook(
        staleSig,
        staleTs,
        { rawBody: rawCompact } as never,
        dto
      ),
    UnauthorizedException
  );

  // Different whitespace formatting with compact signature fails
  await assert.rejects(
    () =>
      controller.handleWebhook(
        sigCompact,
        ts,
        { rawBody: rawPretty } as never,
        dto
      ),
    UnauthorizedException
  );

  // Concurrent duplicate webhook calls (both pass initial findUnique) resolve idempotently
  let racePreChecks = 0;
  const concurrentPrisma = {
    ...mockPrisma,
    payment: {
      ...mockPrisma.payment,
      findUnique: async ({ where }: { where: { providerEventId: string } }) => {
        racePreChecks += 1;
        // First 2 calls simulate both concurrent requests passing the pre-check before commit;
        // subsequent lookup inside the P2002 catch sees the committed payment.
        if (racePreChecks <= 2) return null;
        return seenEvents.has(where.providerEventId) ? { id: 'pay-1' } : null;
      },
    },
  };
  const concurrentController = new CommerceController(concurrentPrisma as never);
  const [c1, c2] = await Promise.all([
    concurrentController.handleWebhook(
      sigCompact,
      ts,
      { rawBody: rawCompact } as never,
      dto
    ),
    concurrentController.handleWebhook(
      sigCompact,
      ts,
      { rawBody: rawCompact } as never,
      dto
    ),
  ]);
  assert.deepEqual(
    [c1, c2].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
    [{ deduplicated: true }, { processed: true }]
  );
  assert.equal(orderStatus, 'PAID');
  assert.equal(createdInvoices.length, 1);
  assert.equal(createdLicenses.length, 1);
});

test('NestJS + FastifyAdapter with rawBody:true verifies exact raw HTTP payload bytes', async () => {
  const env = loadEnv();
  const seenEvents = new Set<string>();
  const mockPrisma = {
    payment: {
      findUnique: async ({ where }: { where: { providerEventId: string } }) =>
        seenEvents.has(where.providerEventId) ? { id: 'pay-http-1' } : null,
      create: async ({ data }: { data: { providerEventId: string } }) => {
        seenEvents.add(data.providerEventId);
        return { id: 'pay-http-1' };
      },
    },
    order: {
      findUnique: async () => ({
        id: 'ord-http-1',
        customerId: 'cust-1',
        totalCents: 1500,
        currency: 'USD',
        items: [{ productId: 'prod-1', quantity: 1 }],
      }),
      update: async () => ({}),
    },
    invoice: { create: async () => ({}) },
    license: { create: async () => ({}) },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma),
  };

  Reflect.defineMetadata('design:paramtypes', [PrismaService], CommerceController);

  @Module({
    controllers: [CommerceController],
    providers: [{ provide: PrismaService, useValue: mockPrisma }],
  })
  class WebhookTestModule {}

  const app = await NestFactory.create<NestFastifyApplication>(
    WebhookTestModule,
    new FastifyAdapter(),
    { rawBody: true, logger: false }
  );
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })
  );
  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  try {
    const ts = String(Math.floor(Date.now() / 1000));
    const prettyJson = '{\n  "eventId": "evt-http-1",\n  "orderId": "ord-http-1",\n  "status": "failed"\n}';
    const compactJson = JSON.stringify({
      eventId: 'evt-http-1',
      orderId: 'ord-http-1',
      status: 'failed',
    });

    // Signature computed over compact JSON fails when pretty JSON is sent over HTTP
    const compactSig = signWebhook(env.PAYMENT_WEBHOOK_SECRET, ts, compactJson);
    const badRes = await app.inject({
      method: 'POST',
      url: '/commerce/payments/webhook',
      headers: {
        'content-type': 'application/json',
        'x-amrix-signature': compactSig,
        'x-amrix-timestamp': ts,
      },
      payload: prettyJson,
    });
    assert.equal(badRes.statusCode, 401);

    // Signature computed over exact pretty raw HTTP bytes succeeds
    const prettySig = signWebhook(env.PAYMENT_WEBHOOK_SECRET, ts, prettyJson);
    const okRes = await app.inject({
      method: 'POST',
      url: '/commerce/payments/webhook',
      headers: {
        'content-type': 'application/json',
        'x-amrix-signature': prettySig,
        'x-amrix-timestamp': ts,
      },
      payload: prettyJson,
    });
    assert.equal(okRes.statusCode, 201);
    assert.deepEqual(okRes.json(), { processed: true });
  } finally {
    await app.close();
  }
});


test('CommerceController P2002 handler distinguishes duplicate providerEventId from unrelated P2002 and propagates errors', async () => {
  const env = loadEnv();
  const ts = String(Math.floor(Date.now() / 1000));

  // 1. Unrelated P2002 (e.g., Invoice.orderId unique constraint on a distinct eventId) must rethrow
  const unrelatedP2002 = Object.assign(new Error('Unique constraint failed on Invoice.orderId'), {
    code: 'P2002',
    meta: { target: 'Invoice_orderId_key' },
  });
  const unrelatedPrisma = {
    payment: {
      findUnique: async () => null, // distinct eventId does NOT exist
      create: async () => ({ id: 'pay-new' }),
    },
    order: {
      findUnique: async () => ({
        id: 'ord-already-invoiced',
        customerId: 'cust-1',
        totalCents: 1900,
        currency: 'USD',
        items: [{ productId: 'prod-1', quantity: 1 }],
      }),
      update: async () => ({}),
    },
    invoice: {
      create: async () => {
        throw unrelatedP2002;
      },
    },
    license: { create: async () => ({}) },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(unrelatedPrisma),
  };
  const unrelatedController = new CommerceController(unrelatedPrisma as never);
  const distinctDto = {
    eventId: 'evt-distinct-2',
    orderId: 'ord-already-invoiced',
    status: 'paid' as const,
  };
  const distinctRaw = Buffer.from(JSON.stringify(distinctDto), 'utf8');
  const distinctSig = signWebhook(env.PAYMENT_WEBHOOK_SECRET, ts, distinctRaw);

  await assert.rejects(
    () =>
      unrelatedController.handleWebhook(
        distinctSig,
        ts,
        { rawBody: distinctRaw } as never,
        distinctDto
      ),
    (err: unknown) =>
      err instanceof Error &&
      (err as { code?: string }).code === 'P2002' &&
      err.message.includes('Invoice.orderId')
  );

  // 2. Non-P2002 error inside transaction must propagate
  const dbDownErr = new Error('Connection lost mid-transaction');
  const failingPrisma = {
    ...unrelatedPrisma,
    invoice: {
      create: async () => {
        throw dbDownErr;
      },
    },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(failingPrisma),
  };
  const failingController = new CommerceController(failingPrisma as never);
  await assert.rejects(
    () =>
      failingController.handleWebhook(
        distinctSig,
        ts,
        { rawBody: distinctRaw } as never,
        distinctDto
      ),
    (err: unknown) =>
      err instanceof Error && err.message === 'Connection lost mid-transaction'
  );

  // 3. Lookup failure during P2002 verification must propagate (not return deduplicated)
  let findCalls = 0;
  const lookupFailErr = new Error('Lookup unavailable');
  const lookupFailPrisma = {
    ...unrelatedPrisma,
    payment: {
      findUnique: async () => {
        findCalls += 1;
        if (findCalls === 1) return null;
        throw lookupFailErr;
      },
      create: async () => {
        throw Object.assign(new Error('Unique constraint'), { code: 'P2002' });
      },
    },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(lookupFailPrisma),
  };
  const lookupFailController = new CommerceController(lookupFailPrisma as never);
  await assert.rejects(
    () =>
      lookupFailController.handleWebhook(
        distinctSig,
        ts,
        { rawBody: distinctRaw } as never,
        distinctDto
      ),
    (err: unknown) =>
      err instanceof Error && err.message === 'Lookup unavailable'
  );

  // 4. Failed-payment webhook retains existing FAILED behavior without creating invoice/license
  let updatedOrderStatus = 'PENDING';
  let invoiceCreated = false;
  let licenseCreated = false;
  const failedPrisma = {
    payment: {
      findUnique: async () => null,
      create: async () => ({ id: 'pay-failed' }),
    },
    order: {
      findUnique: async () => ({
        id: 'ord-fail-1',
        customerId: 'cust-1',
        totalCents: 1900,
        currency: 'USD',
        items: [{ productId: 'prod-1', quantity: 1 }],
      }),
      update: async ({ data }: { data: { status: string } }) => {
        updatedOrderStatus = data.status;
        return {};
      },
    },
    invoice: {
      create: async () => {
        invoiceCreated = true;
        return {};
      },
    },
    license: {
      create: async () => {
        licenseCreated = true;
        return {};
      },
    },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(failedPrisma),
  };
  const failedController = new CommerceController(failedPrisma as never);
  const failedDto = {
    eventId: 'evt-fail-1',
    orderId: 'ord-fail-1',
    status: 'failed' as const,
  };
  const failedRaw = Buffer.from(JSON.stringify(failedDto), 'utf8');
  const failedSig = signWebhook(env.PAYMENT_WEBHOOK_SECRET, ts, failedRaw);
  const failedRes = await failedController.handleWebhook(
    failedSig,
    ts,
    { rawBody: failedRaw } as never,
    failedDto
  );
  assert.deepEqual(failedRes, { processed: true });
  assert.equal(updatedOrderStatus, 'FAILED');
  assert.equal(invoiceCreated, false);
  assert.equal(licenseCreated, false);
});
