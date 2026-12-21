/**
 * is-super-admin
 *
 * Authorizes a request only when the database User record identified by the
 * caller's Entra object ID (`req.identity.oid`, set by `is-authenticated`) has
 * role `UserRole.SUPER_ADMIN`. On success the loaded record is attached as
 * `req.currentUser` and the request proceeds.
 *
 * Rules:
 * - Must run AFTER `is-authenticated` (see config/policies.js).
 * - The role is read only from the database. Any role in the body, query,
 *   headers or token claims is ignored.
 * - The user is never created or upserted here. Provisioning belongs to
 *   GET /api/me.
 * - Database errors are not caught. They propagate so Sails answers with the
 *   standard serverError (500) response.
 * - Tokens, Authorization headers and secrets are never logged.
 */
import { UserRole } from '../lib/roles';

/** Identity fields this policy relies on (set by is-authenticated). */
interface SuperAdminPolicyIdentity {
  oid?: string;
}

/** Minimal shape of the stored User record this policy needs. */
export interface SuperAdminUserRecord {
  id: string;
  role: string;
  [attribute: string]: unknown;
}

/** Request fields read and written by this policy. */
export interface SuperAdminPolicyRequest {
  identity?: SuperAdminPolicyIdentity;
  currentUser?: SuperAdminUserRecord;
}

/** Custom JSON responses provided by api/responses/*. */
export interface SuperAdminPolicyResponse {
  unauthorized(message?: string): unknown;
  forbidden(message?: string): unknown;
}

export type SuperAdminPolicyProceed = () => unknown;

/** Subset of the Waterline User model used by this policy. */
interface UserModelLike {
  findOne(criteria: { id: string }): PromiseLike<SuperAdminUserRecord | undefined | null>;
}

const UNAUTHENTICATED_MESSAGE = 'Authentication is required.';
const FORBIDDEN_MESSAGE = 'This action requires the SUPER_ADMIN role.';

/**
 * Resolve the Waterline `User` model global registered by Sails at lift time.
 * Resolved per call so tests can substitute a stub.
 */
function getUserModel(): UserModelLike {
  return (globalThis as unknown as { User: UserModelLike }).User;
}

async function isSuperAdmin(
  req: SuperAdminPolicyRequest,
  res: SuperAdminPolicyResponse,
  proceed: SuperAdminPolicyProceed,
): Promise<unknown> {
  const oid = req.identity?.oid;

  // Defensive guard: is-authenticated should already have rejected this.
  if (typeof oid !== 'string' || oid.length === 0) {
    return res.unauthorized(UNAUTHENTICATED_MESSAGE);
  }

  // Errors are intentionally not caught: they propagate to serverError (500).
  const user = await getUserModel().findOne({ id: oid });

  if (!user) {
    return res.forbidden(FORBIDDEN_MESSAGE);
  }

  if (user.role !== UserRole.SUPER_ADMIN) {
    return res.forbidden(FORBIDDEN_MESSAGE);
  }

  req.currentUser = user;
  return proceed();
}

export = isSuperAdmin;
