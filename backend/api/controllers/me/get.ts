/**
 * GET /api/me
 *
 * Upserts the signed-in user's User record from the verified Entra identity
 * attached to the request by the is-authenticated policy, and returns it.
 */

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  conversation_id: string | null;
}

interface Identity {
  oid: string;
  name: string;
  email: string;
}

interface SailsLike {
  helpers: {
    upsertCurrentUser: {
      with(inputs: Identity): PromiseLike<UserRecord>;
    };
  };
}

interface Exits {
  success(output: UserRecord): unknown;
  unauthorized(output?: unknown): unknown;
}

const IDENTITY_KEYS = ['auth', 'identity', 'entra', 'user', 'claims'] as const;

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * Reads the verified identity attached by is-authenticated. The policy has already
 * verified the token and mapped claims; this only reads the resulting object.
 */
function readIdentity(req: unknown): Identity | undefined {
  if (typeof req !== 'object' || req === null) {
    return undefined;
  }
  const bag = req as Record<string, unknown>;
  for (const key of IDENTITY_KEYS) {
    const candidate = bag[key];
    if (typeof candidate !== 'object' || candidate === null) {
      continue;
    }
    const c = candidate as Record<string, unknown>;
    const nested = typeof c.claims === 'object' && c.claims !== null ? (c.claims as Record<string, unknown>) : undefined;
    const oid = str(c.oid) ?? (nested ? str(nested.oid) : undefined);
    if (!oid) {
      continue;
    }
    const email =
      str(c.email) ??
      str(c.preferred_username) ??
      str(c.upn) ??
      (nested ? str(nested.email) ?? str(nested.preferred_username) ?? str(nested.upn) : undefined);
    const name = str(c.name) ?? (nested ? str(nested.name) : undefined) ?? email;
    if (!email || !name) {
      continue;
    }
    return { oid, name, email };
  }
  return undefined;
}

export = {
  friendlyName: 'Get current user',

  description: 'Find or create the signed-in user and return it.',

  inputs: {},

  exits: {
    success: { description: 'The current user.' },
    unauthorized: { responseType: 'unauthorized', description: 'No verified identity on the request.' },
  },

  fn: async function (this: { req: unknown }, _inputs: Record<string, never>, exits: Exits): Promise<unknown> {
    const identity = readIdentity(this.req);
    if (!identity) {
      return exits.unauthorized();
    }
    const sails = (globalThis as unknown as { sails: SailsLike }).sails;
    const user = await sails.helpers.upsertCurrentUser.with(identity);
    return exits.success({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      conversation_id: user.conversation_id ?? null,
    });
  },
};
