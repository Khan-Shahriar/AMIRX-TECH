import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEnv } from '../src/config/env';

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
