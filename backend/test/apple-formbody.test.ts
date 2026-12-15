import 'reflect-metadata';
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign as rsaSign } from 'node:crypto';
import { Module, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import fastifyCookie from '@fastify/cookie';
import { AuthController } from '../src/modules/auth/auth.controller';
import { AuthService } from '../src/modules/auth/auth.service';
import { sha256 } from '../src/modules/auth/password.util';

function base64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

test('POST /auth/oauth/apple/callback parses application/x-www-form-urlencoded form_post and enforces state/nonce/JWKS', async () => {
  const prevAppleClientId = process.env.APPLE_CLIENT_ID;
  const prevAppleTeamId = process.env.APPLE_TEAM_ID;
  const prevAppleKeyId = process.env.APPLE_KEY_ID;
  const prevFrontendUrl = process.env.FRONTEND_URL;
  process.env.APPLE_CLIENT_ID = 'com.amrixtech.web.test';
  process.env.APPLE_TEAM_ID = 'TEAMTEST12';
  process.env.APPLE_KEY_ID = 'KEYTEST123';
  process.env.FRONTEND_URL = 'https://www.amrixtech.com';

  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const jwk = publicKey.export({ format: 'jwk' }) as Record<string, unknown>;
  jwk.kid = 'apple-form-test-kid';
  jwk.use = 'sig';
  jwk.alg = 'RS256';

  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => ({
    ok: true,
    json: async () => ({ keys: [jwk] }),
  })) as unknown as typeof fetch;

  const linkedUser = {
    id: 'apple-user-1',
    email: 'apple.user@example.test',
    emailVerified: true,
    status: 'ACTIVE',
    profile: { fullName: 'Apple Test User' },
    roles: [
      {
        role: {
          slug: 'customer',
          permissions: [],
        },
      },
    ],
  };

  const mockPrisma = {
    authAccount: {
      findUnique: async () => ({
        userId: linkedUser.id,
        user: linkedUser,
      }),
    },
    user: {
      findUnique: async () => linkedUser,
    },
    session: { create: async () => ({ id: 'sess-apple-1' }) },
  };
  const mockAudit = { log: async () => undefined };
  const mockEmail = {
    sendVerificationEmail: async () => undefined,
    sendPasswordResetEmail: async () => undefined,
  };
  const authService = new AuthService(
    mockPrisma as never,
    mockAudit as never,
    mockEmail as never
  );

  Reflect.defineMetadata('design:paramtypes', [AuthService], AuthController);

  @Module({
    controllers: [AuthController],
    providers: [{ provide: AuthService, useValue: authService }],
  })
  class AppleFormTestModule {}

  const app = await NestFactory.create<NestFastifyApplication>(
    AppleFormTestModule,
    new FastifyAdapter(),
    { rawBody: true, logger: false }
  );
  await app.register(fastifyCookie);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })
  );
  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  try {
    const state = 'apple-form-state-123456';
    const rawNonce = 'apple-form-nonce-123456';
    const cookiePayload = encodeURIComponent(JSON.stringify({ state, nonce: rawNonce }));

    const header = base64Url(
      JSON.stringify({ alg: 'RS256', kid: 'apple-form-test-kid', typ: 'JWT' })
    );
    const claims = base64Url(
      JSON.stringify({
        iss: 'https://appleid.apple.com',
        aud: 'com.amrixtech.web.test',
        sub: 'apple-sub-form-1',
        email: 'apple.user@example.test',
        email_verified: true,
        nonce: sha256(rawNonce),
        exp: Math.floor(Date.now() / 1000) + 300,
      })
    );
    const sig = base64Url(
      rsaSign('RSA-SHA256', Buffer.from(`${header}.${claims}`), privateKey)
    );
    const idToken = `${header}.${claims}.${sig}`;

    // 1. Missing id_token in form_post rejected
    const missingTokenRes = await app.inject({
      method: 'POST',
      url: '/auth/oauth/apple/callback',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        cookie: `amrix_oauth_state=${cookiePayload}`,
      },
      payload: `state=${encodeURIComponent(state)}`,
    });
    assert.equal(missingTokenRes.statusCode, 401);

    // 2. Invalid state in form_post rejected
    const badStateRes = await app.inject({
      method: 'POST',
      url: '/auth/oauth/apple/callback',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        cookie: `amrix_oauth_state=${cookiePayload}`,
      },
      payload: `id_token=${encodeURIComponent(idToken)}&state=wrong-state`,
    });
    assert.equal(badStateRes.statusCode, 401);

    // 3. Valid URL-encoded form_post succeeds, sets cookies, and redirects to /portal
    const okRes = await app.inject({
      method: 'POST',
      url: '/auth/oauth/apple/callback',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        cookie: `amrix_oauth_state=${cookiePayload}`,
      },
      payload: `id_token=${encodeURIComponent(idToken)}&state=${encodeURIComponent(state)}&code=apple-code-1`,
    });
    assert.equal(okRes.statusCode, 302);
    assert.equal(okRes.headers.location, 'https://www.amrixtech.com/portal');
    const setCookies = okRes.headers['set-cookie'];
    const cookieText = Array.isArray(setCookies) ? setCookies.join('; ') : String(setCookies ?? '');
    assert.ok(cookieText.includes('amrix_session='));
    assert.ok(cookieText.includes('amrix_refresh='));
  } finally {
    globalThis.fetch = originalFetch;
    process.env.APPLE_CLIENT_ID = prevAppleClientId;
    process.env.APPLE_TEAM_ID = prevAppleTeamId;
    process.env.APPLE_KEY_ID = prevAppleKeyId;
    process.env.FRONTEND_URL = prevFrontendUrl;
    await app.close();
  }
});
