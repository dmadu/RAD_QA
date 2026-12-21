/**
 * Test support (not a spec): local jose key set and an Entra v2-like access
 * token signer. The public JWKS can be injected through
 * sails.config.custom.entra.jwks so auth code verifies tokens locally.
 */
import { randomUUID } from 'node:crypto';
import {
  exportJWK,
  generateKeyPair,
  SignJWT,
  type JSONWebKeySet,
  type JWTPayload,
  type KeyLike,
} from 'jose';

export const TEST_KID = 'rad-test-key-1';
export const TEST_ALG = 'RS256';
export const TEST_TENANT_ID =
  process.env.ENTRA_TENANT_ID ?? '11111111-1111-4111-8111-111111111111';
export const TEST_API_CLIENT_ID =
  process.env.ENTRA_API_CLIENT_ID ?? '22222222-2222-4222-8222-222222222222';
export const TEST_AUDIENCE = `api://${TEST_API_CLIENT_ID}`;
export const TEST_ISSUER = `https://login.microsoftonline.com/${TEST_TENANT_ID}/v2.0`;
export const TEST_SCOPE = 'access_as_user';

export interface EntraClaims extends JWTPayload {
  oid?: string;
  tid?: string;
  scp?: string;
  name?: string;
  preferred_username?: string;
  ver?: string;
}

export interface SignEntraTokenOptions {
  /** Lifetime in seconds from now (default 3600). Ignored when claims.exp is given. */
  expiresInSeconds?: number;
  /** Produce an already expired token. */
  expired?: boolean;
  /** Override the kid header (e.g. to simulate an unknown key). */
  kid?: string;
  /** Claim names to remove from the final payload. */
  omit?: string[];
}

interface TestKeyPair {
  privateKey: KeyLike;
  jwks: JSONWebKeySet;
}

let keyPairPromise: Promise<TestKeyPair> | undefined;

async function createKeyPair(): Promise<TestKeyPair> {
  const { privateKey, publicKey } = await generateKeyPair(TEST_ALG);
  const publicJwk = await exportJWK(publicKey);
  return {
    privateKey,
    jwks: { keys: [{ ...publicJwk, kid: TEST_KID, alg: TEST_ALG, use: 'sig' }] },
  };
}

function getKeyPair(): Promise<TestKeyPair> {
  if (!keyPairPromise) {
    keyPairPromise = createKeyPair();
  }
  return keyPairPromise;
}

/** Public JWKS for the run-wide test key pair (generated once). */
export async function getTestJwks(): Promise<JSONWebKeySet> {
  const { jwks } = await getKeyPair();
  return { keys: jwks.keys.map((key) => ({ ...key })) };
}

/** Signs an Entra v2-like access token; any claim may be overridden. */
export async function signEntraToken(
  claims: EntraClaims = {},
  options: SignEntraTokenOptions = {},
): Promise<string> {
  const { privateKey } = await getKeyPair();
  const now = Math.floor(Date.now() / 1000);
  const lifetime = options.expiresInSeconds ?? 3600;
  const oid = randomUUID();

  const defaults: EntraClaims = {
    oid,
    sub: oid,
    tid: TEST_TENANT_ID,
    iss: TEST_ISSUER,
    aud: TEST_AUDIENCE,
    azp: randomUUID(),
    scp: TEST_SCOPE,
    name: 'Test User',
    preferred_username: `test.user.${oid}@uts.edu.au`,
    ver: '2.0',
    iat: options.expired ? now - 7200 : now,
    nbf: options.expired ? now - 7200 : now,
    exp: options.expired ? now - 3600 : now + lifetime,
  };

  const payload: Record<string, unknown> = { ...defaults, ...claims };
  for (const name of options.omit ?? []) {
    delete payload[name];
  }

  return new SignJWT(payload)
    .setProtectedHeader({ alg: TEST_ALG, kid: options.kid ?? TEST_KID, typ: 'JWT' })
    .sign(privateKey);
}
