import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import type { JWTPayload, JWTVerifyGetKey, KeyLike } from 'jose';

export const TEST_TENANT_ID = '11111111-1111-1111-1111-111111111111';
export const TEST_API_CLIENT_ID = '22222222-2222-2222-2222-222222222222';
export const TEST_ISSUER = `https://login.microsoftonline.com/${TEST_TENANT_ID}/v2.0`;
export const TEST_AUDIENCE = `api://${TEST_API_CLIENT_ID}`;
export const TEST_KID = 'test-key-1';

interface KeyMaterial {
  privateKey: KeyLike;
  jwks: JWTVerifyGetKey;
}

let cached: KeyMaterial | undefined;

export async function getTestKeys(): Promise<KeyMaterial> {
  if (!cached) {
    const { privateKey, publicKey } = await generateKeyPair('RS256');
    const jwk = await exportJWK(publicKey);
    cached = {
      privateKey,
      jwks: createLocalJWKSet({ keys: [{ ...jwk, kid: TEST_KID, alg: 'RS256', use: 'sig' }] })
    };
  }
  return cached;
}

export async function getTestJwks(): Promise<JWTVerifyGetKey> {
  return (await getTestKeys()).jwks;
}

export async function generateOtherPrivateKey(): Promise<KeyLike> {
  return (await generateKeyPair('RS256')).privateKey;
}

export interface SignOptions {
  claims?: JWTPayload;
  issuer?: string;
  audience?: string;
  expiresIn?: string | number;
  privateKey?: KeyLike;
}

export const DEFAULT_CLAIMS: JWTPayload = {
  oid: 'aaaaaaaa-0000-0000-0000-000000000001',
  name: 'Test User',
  email: 'test.user@uts.edu.au',
  preferred_username: 'test.user@uts.edu.au',
  scp: 'access_as_user'
};

export async function signTestToken(options: SignOptions = {}): Promise<string> {
  const key = options.privateKey ?? (await getTestKeys()).privateKey;
  return new SignJWT({ ...DEFAULT_CLAIMS, ...(options.claims ?? {}) })
    .setProtectedHeader({ alg: 'RS256', kid: TEST_KID })
    .setIssuer(options.issuer ?? TEST_ISSUER)
    .setAudience(options.audience ?? TEST_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(options.expiresIn ?? '10m')
    .sign(key);
}
