import { RAD_USER } from '../lib/roles';

/**
 * upsert-current-user
 *
 * Finds or creates the User record for a verified Entra identity.
 * - First call: creates User { id: oid, name, email, role: RAD_USER }.
 * - Later calls: reuses the record and refreshes name/email only when they changed.
 * - Never modifies role or conversation_id.
 *
 * Usage: await sails.helpers.upsertCurrentUser.with({ oid, name, email })
 */

interface UpsertInputs {
  oid: string;
  name: string;
  email: string;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  conversation_id: string | null;
}

interface FetchableQuery<T> extends PromiseLike<T> {
  fetch(): PromiseLike<T>;
}

interface UserModel {
  findOne(criteria: { id: string }): PromiseLike<UserRecord | undefined>;
  create(values: Omit<UserRecord, 'conversation_id'> & { conversation_id?: string | null }): FetchableQuery<UserRecord>;
  updateOne(criteria: { id: string }): { set(values: Partial<UserRecord>): PromiseLike<UserRecord | undefined> };
}

interface SailsLike {
  models: { user: UserModel };
  log: { info(...args: unknown[]): void };
}

function getSails(): SailsLike {
  return (globalThis as unknown as { sails: SailsLike }).sails;
}

function isUniqueViolation(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) {
    return false;
  }
  const e = err as { code?: unknown; raw?: unknown; cause?: unknown };
  if (e.code === 'E_UNIQUE' || e.code === '23505') {
    return true;
  }
  if (typeof e.raw === 'object' && e.raw !== null && (e.raw as { code?: unknown }).code === '23505') {
    return true;
  }
  if (typeof e.cause === 'object' && e.cause !== null) {
    const c = e.cause as { code?: unknown; raw?: unknown };
    if (c.code === 'E_UNIQUE' || c.code === '23505') {
      return true;
    }
    if (typeof c.raw === 'object' && c.raw !== null && (c.raw as { code?: unknown }).code === '23505') {
      return true;
    }
  }
  return false;
}

async function refresh(model: UserModel, existing: UserRecord, name: string, email: string): Promise<UserRecord> {
  if (existing.name === name && existing.email === email) {
    return existing;
  }
  const updated = await model.updateOne({ id: existing.id }).set({ name, email });
  return updated ?? { ...existing, name, email };
}

export = {
  friendlyName: 'Upsert current user',

  description: 'Find or create the User record for the verified Entra identity and refresh name/email.',

  inputs: {
    oid: { type: 'string', required: true, description: 'Entra object ID (oid) claim.' },
    name: { type: 'string', required: true, description: 'Display name from verified claims.' },
    email: { type: 'string', required: true, description: 'Email from verified claims.' },
  },

  exits: {
    success: { description: 'The User record.' },
  },

  fn: async function (inputs: UpsertInputs): Promise<UserRecord> {
    const sails = getSails();
    const model = sails.models.user;
    const { oid, name, email } = inputs;

    const existing = await model.findOne({ id: oid });
    if (existing) {
      return refresh(model, existing, name, email);
    }

    try {
      const created = await model.create({ id: oid, name, email, role: RAD_USER }).fetch();
      sails.log.info(`Provisioned user ${oid}`);
      return created;
    } catch (err: unknown) {
      // Concurrent first call: another request created the row first.
      if (!isUniqueViolation(err)) {
        throw err;
      }
      const raced = await model.findOne({ id: oid });
      if (!raced) {
        throw err;
      }
      return refresh(model, raced, name, email);
    }
  },
};
