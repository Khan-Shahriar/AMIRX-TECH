import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import * as jwt from 'jsonwebtoken';
import { verifyAppleIdentityToken } from '../src/modules/auth/apple-jwks.util';
import { AuthService } from '../src/modules/auth/auth.service';
import { hashPassword, sha256 } from '../src/modules/auth/password.util';

test('Apple identity token verification accepts valid RS256 token and rejects forged/invalid claims', async () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const jwk = publicKey.export({ format: 'jwk' }) as Record<string, unknown>;
  jwk.kid = 'apple-key-1';
  jwk.alg = 'RS256';
  const keysProvider = async () => [jwk as never];

  const nonceHash = sha256('raw-nonce-123');
  const validToken = jwt.sign(
    { sub: 'apple-user-1', email: 'user@amrixtech.com', nonce: nonceHash },
    privateKey,
    {
      algorithm: 'RS256',
      keyid: 'apple-key-1',
      issuer: 'https://appleid.apple.com',
      audience: 'com.amrixtech.web',
      expiresIn: 300,
    }
  );

  const claims = await verifyAppleIdentityToken(
    validToken,
    'com.amrixtech.web',
    nonceHash,
    keysProvider
  );
  assert.equal(claims.sub, 'apple-user-1');

  // Forged signature with a different keypair
  const attackerKeys = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const forgedToken = jwt.sign(
    { sub: 'apple-user-1', email: 'user@amrixtech.com', nonce: nonceHash },
    attackerKeys.privateKey,
    {
      algorithm: 'RS256',
      keyid: 'apple-key-1',
      issuer: 'https://appleid.apple.com',
      audience: 'com.amrixtech.web',
      expiresIn: 300,
    }
  );
  await assert.rejects(() =>
    verifyAppleIdentityToken(forgedToken, 'com.amrixtech.web', nonceHash, keysProvider)
  );

  // Wrong nonce
  await assert.rejects(() =>
    verifyAppleIdentityToken(validToken, 'com.amrixtech.web', sha256('wrong'), keysProvider)
  );

  // Wrong audience
  await assert.rejects(() =>
    verifyAppleIdentityToken(validToken, 'com.other.app', nonceHash, keysProvider)
  );
});

test('AuthService enforces OAuth state, prevents unsafe auto-linking, and requires emailVerified on login', async () => {
  const unverifiedHash = await hashPassword('Password#123');
  let deletedSessions = 0;

  const mockPrisma = {
    user: {
      findUnique: async ({ where }: { where: { email?: string; id?: string } }) => {
        if (where.email === 'unverified@amrixtech.com') {
          return {
            id: 'u1',
            email: 'unverified@amrixtech.com',
            emailVerified: false,
            passwordHash: unverifiedHash,
            status: 'PENDING_VERIFICATION',
          };
        }
        if (where.email === 'existing@amrixtech.com') {
          return { id: 'u2', email: 'existing@amrixtech.com' };
        }
        return null;
      },
      update: async () => ({ id: 'u1', email: 'unverified@amrixtech.com' }),
    },
    authAccount: {
      findUnique: async () => null,
    },
    verificationToken: {
      findUnique: async () => ({
        id: 'vt1',
        email: 'unverified@amrixtech.com',
        purpose: 'PASSWORD_RESET',
        usedAt: null,
        expiresAt: new Date(Date.now() + 60_000),
      }),
      update: async () => ({}),
      updateMany: async () => ({ count: 1 }),
    },
    session: {
      deleteMany: async () => {
        deletedSessions += 1;
        return { count: 2 };
      },
    },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma),
  };

  const mockAudit = { log: async () => {} };
  const mockEmail = {
    sendVerificationEmail: async () => {},
    sendPasswordResetEmail: async () => {},
  };

  const service = new AuthService(
    mockPrisma as never,
    mockAudit as never,
    mockEmail as never
  );

  // 1. OAuth state mismatch must throw
  assert.throws(() => service.verifyOAuthState('bad-state', 'expected-state'));

  // 2. Unsafe automatic OAuth account linking must be rejected
  await assert.rejects(
    () =>
      service.upsertOAuthUser({
        provider: 'GOOGLE',
        providerAccountId: 'g-123',
        email: 'existing@amrixtech.com',
        fullName: 'Existing User',
      }),
    /already exists/
  );

  // 3. Unverified email login must be rejected
  await assert.rejects(
    () =>
      service.login(
        { email: 'unverified@amrixtech.com', password: 'Password#123' },
        {}
      ),
    /verify your email/
  );

  // 4. Password reset must revoke existing sessions
  await service.resetPassword({
    token: 'raw-reset-token',
    newPassword: 'NewSecurePassword#2026',
  });
  assert.equal(deletedSessions, 1);
});

test('Atomic refresh-token rotation allows single use and rejects replay/concurrent reuse', async () => {
  let consumed = false;
  const mockPrisma = {
    user: {
      findUnique: async () => ({
        id: 'u1',
        email: 'user@amrixtech.com',
        status: 'ACTIVE',
        profile: { fullName: 'User One' },
        roles: [{ role: { slug: 'customer', permissions: [] } }],
      }),
    },
    session: {
      findUnique: async () => ({
        id: 's1',
        userId: 'u1',
        tokenHash: sha256('refresh-1'),
        expiresAt: new Date(Date.now() + 60_000),
      }),
      deleteMany: async () => {
        if (consumed) return { count: 0 };
        consumed = true;
        return { count: 1 };
      },
      create: async () => ({ id: 's2' }),
    },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma),
  };

  const service = new AuthService(
    mockPrisma as never,
    { log: async () => {} } as never,
    {} as never
  );

  const [r1, r2] = await Promise.allSettled([
    service.rotateRefreshToken('refresh-1', {}),
    service.rotateRefreshToken('refresh-1', {}),
  ]);

  const fulfilled = [r1, r2].filter((r) => r.status === 'fulfilled');
  const rejected = [r1, r2].filter((r) => r.status === 'rejected');
  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
});
