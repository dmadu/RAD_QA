import type { EntraIdentity } from '../../types/entra';

interface PolicyRequest {
  headers: Record<string, string | string[] | undefined>;
  identity?: EntraIdentity;
}

interface PolicyResponse {
  unauthorized: (message?: string) => unknown;
}

interface HelperCall {
  tolerate: (exit: string) => Promise<EntraIdentity | undefined>;
}

interface SailsWithHelpers {
  helpers: { verifyEntraToken: { with: (inputs: { token: string }) => HelperCall } };
}

const GENERIC_MESSAGE = 'Authentication required.';

export function extractBearerToken(header: string | string[] | undefined): string | null {
  if (typeof header !== 'string') {
    return null;
  }
  const match = /^\s*bearer\s+(\S+)\s*$/i.exec(header);
  return match ? match[1] : null;
}

async function isAuthenticated(
  req: PolicyRequest,
  res: PolicyResponse,
  proceed: () => unknown
): Promise<unknown> {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    return res.unauthorized(GENERIC_MESSAGE);
  }

  const app = (globalThis as unknown as { sails: SailsWithHelpers }).sails;
  const identity = await app.helpers.verifyEntraToken.with({ token }).tolerate('invalidToken');
  if (!identity) {
    return res.unauthorized(GENERIC_MESSAGE);
  }

  req.identity = { oid: identity.oid, name: identity.name, email: identity.email };
  return proceed();
}

export default isAuthenticated;
module.exports = isAuthenticated;
module.exports.extractBearerToken = extractBearerToken;
