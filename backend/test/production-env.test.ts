import test from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { loadEnv, resolveTrustProxy } from '../src/config/env';

test('loadEnv rejects insecure dev secrets, localhost DB, and missing email key in production', () => {
  assert.throws(() =>
    loadEnv({
      NODE_ENV: 'production',
      FRONTEND_URL: 'https://www.amrixtech.com',
      CORS_ORIGIN: 'https://www.amrixtech.com',
      DATABASE_URL: 'mysql://user:pass@localhost:3306/db',
    })
  );

  assert.throws(() =>
    loadEnv({
      NODE_ENV: 'production',
      FRONTEND_URL: 'https://www.amrixtech.com',
      CORS_ORIGIN: 'https://www.amrixtech.com',
      DATABASE_URL: 'mysql://user:pass@db.example.com:4000/amrix?sslaccept=strict',
      AUTH_JWT_SECRET: 'a-very-long-unique-production-secret-32-chars',
      DOWNLOAD_SIGNING_SECRET: 'unique-download-secret-32-characters',
      PAYMENT_WEBHOOK_SECRET: 'unique-webhook-secret-16',
      EMAIL_API_KEY: '', // missing email key in production
    })
  );

  const validProd = loadEnv({
    NODE_ENV: 'production',
    FRONTEND_URL: 'https://www.amrixtech.com',
    CORS_ORIGIN: 'https://www.amrixtech.com',
    DATABASE_URL: 'mysql://user:pass@db.example.com:4000/amrix?sslaccept=strict',
    AUTH_JWT_SECRET: 'a-very-long-unique-production-secret-32-chars',
    DOWNLOAD_SIGNING_SECRET: 'unique-download-secret-32-characters',
    PAYMENT_WEBHOOK_SECRET: 'unique-webhook-secret-16',
    EMAIL_API_KEY: 're_live_example_key',
  });
  assert.equal(validProd.NODE_ENV, 'production');
  assert.equal(validProd.PAYMENT_MODE, 'sandbox');
});

test('loadEnv requires TLS (sslaccept=strict) for the production database URL', () => {
  assert.throws(() =>
    loadEnv({
      NODE_ENV: 'production',
      FRONTEND_URL: 'https://www.amrixtech.com',
      CORS_ORIGIN: 'https://www.amrixtech.com',
      DATABASE_URL: 'mysql://user:pass@db.example.com:4000/amrix',
      AUTH_JWT_SECRET: 'a-very-long-unique-production-secret-32-chars',
      DOWNLOAD_SIGNING_SECRET: 'unique-download-secret-32-characters',
      PAYMENT_WEBHOOK_SECRET: 'unique-webhook-secret-16',
      EMAIL_API_KEY: 're_live_example_key',
    })
  );
});

test('loadEnv rejects mismatched Google OAuth credentials', () => {
  assert.throws(() =>
    loadEnv({
      NODE_ENV: 'development',
      GOOGLE_CLIENT_ID: 'only-client-id-set',
      GOOGLE_CLIENT_SECRET: '',
    })
  );
});

test('loadEnv rejects SKIP_DB_AUTH_CHECK=true in production', () => {
  assert.throws(() =>
    loadEnv({
      NODE_ENV: 'production',
      FRONTEND_URL: 'https://www.amrixtech.com',
      CORS_ORIGIN: 'https://www.amrixtech.com',
      DATABASE_URL: 'mysql://user:pass@db.example.com:4000/amrix?sslaccept=strict',
      AUTH_JWT_SECRET: 'a-very-long-unique-production-secret-32-chars',
      DOWNLOAD_SIGNING_SECRET: 'unique-download-secret-32-characters',
      PAYMENT_WEBHOOK_SECRET: 'unique-webhook-secret-16',
      EMAIL_API_KEY: 're_live_example_key',
      SKIP_DB_AUTH_CHECK: 'true',
    })
  );
});


test('TRUST_PROXY_HOPS defaults to 0, accepts positive integers, and rejects invalid values', () => {
  const defaulted = loadEnv({ NODE_ENV: 'development' });
  assert.equal(defaulted.TRUST_PROXY_HOPS, 0);

  const zero = loadEnv({ NODE_ENV: 'development', TRUST_PROXY_HOPS: '0' });
  assert.equal(zero.TRUST_PROXY_HOPS, 0);

  const twoHops = loadEnv({ NODE_ENV: 'development', TRUST_PROXY_HOPS: '2' });
  assert.equal(twoHops.TRUST_PROXY_HOPS, 2);

  for (const invalid of ['-1', '1.5', 'abc', 'true', '1px', '']) {
    assert.throws(() =>
      loadEnv({ NODE_ENV: 'development', TRUST_PROXY_HOPS: invalid })
    );
  }
});

test('Fastify trustProxy ignores spoofed X-Forwarded-For when 0 and respects configured hop count', async () => {
  const untrusted = Fastify({ trustProxy: resolveTrustProxy(0) });
  untrusted.get('/ip', async (req) => ({ ip: req.ip }));
  const r1 = await untrusted.inject({
    method: 'GET',
    url: '/ip',
    remoteAddress: '10.0.0.5',
    headers: { 'x-forwarded-for': '203.0.113.50' },
  });
  assert.equal(r1.json().ip, '10.0.0.5');
  await untrusted.close();

  const trusted1 = Fastify({ trustProxy: resolveTrustProxy(1) });
  trusted1.get('/ip', async (req) => ({ ip: req.ip }));
  const r2 = await trusted1.inject({
    method: 'GET',
    url: '/ip',
    remoteAddress: '10.0.0.5',
    headers: { 'x-forwarded-for': '198.51.100.7, 203.0.113.50' },
  });
  assert.equal(r2.json().ip, '203.0.113.50');
  await trusted1.close();
});
