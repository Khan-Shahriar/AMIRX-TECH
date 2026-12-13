import { createPublicKey, type JsonWebKey } from 'node:crypto';
import * as jwt from 'jsonwebtoken';

export interface AppleIdTokenClaims {
  iss: string;
  aud: string;
  exp: number;
  sub: string;
  email?: string;
  email_verified?: boolean | string;
  nonce?: string;
}

export interface JwkKey extends JsonWebKey {
  kid?: string;
  alg?: string;
  kty: string;
  n?: string;
  e?: string;
}

let cachedKeys: { keys: JwkKey[]; fetchedAt: number } | null = null;
const JWKS_TTL_MS = 60 * 60 * 1000;

export async function fetchApplePublicKeys(): Promise<JwkKey[]> {
  if (cachedKeys && Date.now() - cachedKeys.fetchedAt < JWKS_TTL_MS) {
    return cachedKeys.keys;
  }
  const res = await fetch('https://appleid.apple.com/auth/keys');
  if (!res.ok) {
    throw new Error(`Failed to fetch Apple JWKS (${res.status})`);
  }
  const body = (await res.json()) as { keys?: JwkKey[] };
  if (!Array.isArray(body.keys) || body.keys.length === 0) {
    throw new Error('Apple JWKS response contained no keys');
  }
  cachedKeys = { keys: body.keys, fetchedAt: Date.now() };
  return body.keys;
}

/**
 * Verifies an Apple Sign In id_token signature against Apple's RS256 JWKS,
 * validating issuer, audience, expiration, and nonce.
 */
export async function verifyAppleIdentityToken(
  idToken: string,
  expectedAudience: string,
  expectedNonceHash: string,
  keysProvider: () => Promise<JwkKey[]> = fetchApplePublicKeys
): Promise<AppleIdTokenClaims> {
  const decodedComplete = jwt.decode(idToken, { complete: true }) as {
    header?: { kid?: string; alg?: string };
  } | null;

  const kid = decodedComplete?.header?.kid;
  const alg = decodedComplete?.header?.alg;
  if (!kid || alg !== 'RS256') {
    throw new Error('Unsupported or missing Apple token header');
  }

  const keys = await keysProvider();
  const matchingJwk = keys.find((k) => k.kid === kid && k.kty === 'RSA');
  if (!matchingJwk) {
    throw new Error('No matching Apple signing key found');
  }

  const publicKey = createPublicKey({ key: matchingJwk, format: 'jwk' });
  const claims = jwt.verify(idToken, publicKey, {
    algorithms: ['RS256'],
    issuer: 'https://appleid.apple.com',
    audience: expectedAudience,
  }) as AppleIdTokenClaims;

  if (!claims.sub || !claims.email) {
    throw new Error('Apple identity token missing subject or email');
  }

  if (claims.nonce !== expectedNonceHash) {
    throw new Error('Apple identity token nonce mismatch');
  }

  return claims;
}
