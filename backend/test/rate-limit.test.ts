import test from 'node:test';
import assert from 'node:assert/strict';
import { HttpException, HttpStatus } from '@nestjs/common';
import {
  AUTH_RATE_LIMIT_MAX_BUCKETS,
  AuthRateLimitGuard,
} from '../src/modules/auth/auth.controller';

function makeContext(ip: string, url: string, routeUrl?: string) {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        ip,
        url,
        ...(routeUrl ? { routeOptions: { url: routeUrl } } : {}),
      }),
    }),
  } as never;
}

test('AuthRateLimitGuard normalizes query strings so rotating ?x= cannot bypass limit', () => {
  const guard = new AuthRateLimitGuard();
  for (let i = 0; i < 12; i += 1) {
    assert.equal(
      guard.canActivate(makeContext('192.0.2.10', `/api/v1/auth/login?attempt=${i}`)),
      true
    );
  }
  assert.equal(guard.getBucketCount(), 1);

  assert.throws(
    () =>
      guard.canActivate(
        makeContext('192.0.2.10', '/api/v1/auth/login?bypass=999')
      ),
    (err: unknown) =>
      err instanceof HttpException &&
      err.getStatus() === HttpStatus.TOO_MANY_REQUESTS
  );
});

test('AuthRateLimitGuard uses routeOptions.url when available and prunes expired buckets', () => {
  const realNow = Date.now;
  let now = 1_000_000;
  Date.now = () => now;
  try {
    const guard = new AuthRateLimitGuard(4);
    assert.equal(
      guard.canActivate(makeContext('198.51.100.1', '/api/v1/auth/login?a=1', '/api/v1/auth/login')),
      true
    );
    assert.equal(
      guard.canActivate(makeContext('198.51.100.2', '/api/v1/auth/login?b=2', '/api/v1/auth/login')),
      true
    );
    assert.equal(
      guard.canActivate(makeContext('198.51.100.3', '/api/v1/auth/login?c=3', '/api/v1/auth/login')),
      true
    );
    assert.equal(guard.getBucketCount(), 3);

    // Advance past 60s window so expired entries are pruned on next insert
    now += 61_000;
    assert.equal(
      guard.canActivate(makeContext('198.51.100.4', '/api/v1/auth/login', '/api/v1/auth/login')),
      true
    );
    assert.equal(guard.getBucketCount(), 1);
  } finally {
    Date.now = realNow;
  }
});

test('AuthRateLimitGuard caps buckets at maxBuckets and enforces shared overflow limit', () => {
  assert.equal(AUTH_RATE_LIMIT_MAX_BUCKETS, 10_000);
  const guard = new AuthRateLimitGuard(4);

  // Fill 3 active buckets (maxBuckets - 1)
  for (let i = 1; i <= 3; i += 1) {
    assert.equal(
      guard.canActivate(makeContext(`203.0.113.${i}`, '/api/v1/auth/login')),
      true
    );
  }
  assert.equal(guard.getBucketCount(), 3);

  // Next 12 unique IPs share the single overflow bucket (total buckets <= 4)
  for (let i = 10; i < 22; i += 1) {
    assert.equal(
      guard.canActivate(makeContext(`203.0.113.${i}`, '/api/v1/auth/login')),
      true
    );
    assert.ok(guard.getBucketCount() <= 4);
  }

  // 13th overflow request is blocked
  assert.throws(
    () =>
      guard.canActivate(makeContext('203.0.113.99', '/api/v1/auth/login')),
    (err: unknown) =>
      err instanceof HttpException &&
      err.getStatus() === HttpStatus.TOO_MANY_REQUESTS
  );
});
