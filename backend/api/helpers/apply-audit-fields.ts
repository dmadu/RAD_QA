/**
 * apply-audit-fields
 *
 * Reusable, model-agnostic helper that prepares a set of record values for
 * persistence by stripping any client-supplied identity / audit columns and
 * stamping server-owned audit fields.
 *
 *  - Removes: id, created_by, created_date, updated_by, updated_date
 *  - mode 'create': sets created_by, created_date, updated_by, updated_date
 *  - mode 'update': sets updated_by, updated_date only
 *
 * All timestamps written by a single call share one Date instance, and the
 * acting user id is always supplied by the caller (never the request body).
 *
 * Usage:
 *   await sails.helpers.applyAuditFields.with({ values, userId, mode: 'create' })
 *
 * The input object is never mutated; a new object is always returned.
 */

type AuditMode = 'create' | 'update';

interface ApplyAuditFieldsInputs {
  values: Record<string, unknown>;
  userId: string;
  mode: AuditMode;
}

const PROTECTED_FIELDS: ReadonlySet<string> = new Set([
  'id',
  'created_by',
  'created_date',
  'updated_by',
  'updated_date',
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export = {
  friendlyName: 'Apply audit fields',

  description:
    'Strip client-supplied id/audit fields from record values and set server-owned audit fields.',

  inputs: {
    values: {
      type: 'ref',
      required: true,
      description: 'The record values to persist (any model).',
    },
    userId: {
      type: 'string',
      required: true,
      description: 'The acting user id (User.id, i.e. the Entra oid).',
    },
    mode: {
      type: 'string',
      required: true,
      isIn: ['create', 'update'],
      description: "'create' stamps created_* and updated_*; 'update' stamps updated_* only.",
    },
  },

  exits: {
    success: {
      description: 'A new values object with audit fields applied.',
    },
  },

  fn: function (inputs: ApplyAuditFieldsInputs): Promise<Record<string, unknown>> {
    if (!isPlainRecord(inputs.values)) {
      return Promise.reject(new TypeError('applyAuditFields: values must be a plain object'));
    }

    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(inputs.values)) {
      if (!PROTECTED_FIELDS.has(key)) {
        result[key] = value;
      }
    }

    const now = new Date();
    if (inputs.mode === 'create') {
      result.created_by = inputs.userId;
      result.created_date = now;
    }
    result.updated_by = inputs.userId;
    result.updated_date = now;

    return Promise.resolve(result);
  },
};
