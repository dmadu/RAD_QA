/**
 * Reads the verified Entra object id (oid) that the is-authenticated policy
 * attaches to the request after jose verification. Only server-side,
 * policy-populated properties are inspected; the request body, query and
 * headers are never consulted.
 */

const IDENTITY_PROPERTIES = ['auth', 'identity', 'entra', 'claims', 'tokenClaims', 'user', 'principal'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getVerifiedOid(req: unknown): string | null {
  if (!isRecord(req)) {
    return null;
  }
  for (const property of IDENTITY_PROPERTIES) {
    const candidate = req[property];
    if (isRecord(candidate) && typeof candidate.oid === 'string' && candidate.oid !== '') {
      return candidate.oid;
    }
  }
  return null;
}
