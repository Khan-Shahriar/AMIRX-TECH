import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateRandomToken,
  hashPassword,
  sha256,
  verifyPassword,
} from '../src/modules/auth/password.util';
import { loadEnv } from '../src/config/env';

test('hashPassword and verifyPassword validate matching passwords and reject mismatches', async () => {
  const hash = await hashPassword('AmrixSecure#2026');
  assert.ok(hash.includes(':'));
  assert.equal(await verifyPassword('AmrixSecure#2026', hash), true);
  assert.equal(await verifyPassword('WrongPassword', hash), false);
});

test('sha256 produces deterministic 64-char hex digests and generateRandomToken is unique', () => {
  const digestA = sha256('amrix-token');
  const digestB = sha256('amrix-token');
  assert.equal(digestA, digestB);
  assert.equal(digestA.length, 64);

  const t1 = generateRandomToken(16);
  const t2 = generateRandomToken(16);
  assert.notEqual(t1, t2);
  assert.equal(t1.length, 32);
});

test('loadEnv enforces sandbox payment default in development', () => {
  const env = loadEnv();
  assert.equal(env.PAYMENT_MODE, 'sandbox');
  assert.ok(env.PORT > 0);
});
