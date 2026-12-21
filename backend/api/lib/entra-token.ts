import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { JWTPayload, JWTVerifyGetKey } from 'jose';
import type { EntraIdentity } from '../../types/entra';

export interface EntraConfig {
  tenantId: string;
  apiClientId: string;
  issuer: string;
  audience: string;
  requiredScope: string;
  jwks?: JWTVerifyGetKey;
}

/** Remote JWKS cache, keyed by URL, created once per process. */
const remoteJwksCache = new Map<string, JWTVerifyGetKey>();

export function jwksUrlFor(tenantId: string): string {
  return `https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`;
}

export function getRemoteJwks(tenantId: string): JWTVerifyGetKey {
  const url = jwksUrlFor(tenantId);
  let keySet = remoteJwksCache.get(url);
  if (!keySet) {
    keySet = createRemoteJWKSet(new URL(url));
    remoteJwksCache.set(url, keySet);
  }
  return keySet;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function hasScope(payload: JWTPayload, requiredScope: string): boolean {
  const scp = payload.scp;
  if (typeof scp !== 'string') {
    return false;
  }
  return scp.split(' ').filter(Boolean).includes(requiredScope);
}

/** Maps claims to identity; returns null when oid is missing. */
export function identityFromClaims(payload: JWTPayload): EntraIdentity | null {
  const oid = str(payload.oid);
  if (!oid) {
    return null;
  }
  return {
    oid,
    name: str(payload.name),
    email: str(payload.email) || str(payload.preferred_username)
  };
}

/**
 * Verifies an Entra access token. Returns the identity, or null for any
 * verification failure. Never throws.
 */
export async function verifyEntraAccessToken(
  token: string,
  config: EntraConfig
): Promise<EntraIdentity | null> {
  if (!token || !config.tenantId || !config.apiClientId) {
    return null;
  }
  try {
    const keySet = config.jwks ?? getRemoteJwks(config.tenantId);
    const { payload } = await jwtVerify(token, keySet, {
      issuer: config.issuer,
      audience: config.audience,
      algorithms: ['RS256']
    });
    if (!hasScope(payload, config.requiredScope)) {
      return null;
    }
    return identityFromClaims(payload);
  } catch {
    return null;
  }
}
