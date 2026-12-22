/**
 * Typed, generic wrapper around the `apply-audit-fields` Sails helper so that
 * actions get precise types without using `any`.
 */

export type AuditMode = 'create' | 'update';

export type AuditFieldName = 'id' | 'created_by' | 'created_date' | 'updated_by' | 'updated_date';

export interface CreateAuditFields {
  created_by: string;
  created_date: Date;
  updated_by: string;
  updated_date: Date;
}

export interface UpdateAuditFields {
  updated_by: string;
  updated_date: Date;
}

export type AuditedValues<T, M extends AuditMode> = Omit<T, AuditFieldName> &
  (M extends 'create' ? CreateAuditFields : UpdateAuditFields);

interface ApplyAuditFieldsHelper {
  with(inputs: {
    values: Record<string, unknown>;
    userId: string;
    mode: AuditMode;
  }): PromiseLike<Record<string, unknown>>;
}

interface SailsWithAuditHelper {
  helpers: { applyAuditFields: ApplyAuditFieldsHelper };
}

export async function applyAuditFields<T extends Record<string, unknown>, M extends AuditMode>(
  values: T,
  userId: string,
  mode: M,
): Promise<AuditedValues<T, M>> {
  const runtime = (globalThis as unknown as { sails: SailsWithAuditHelper }).sails;
  const result = await runtime.helpers.applyAuditFields.with({ values, userId, mode });
  return result as AuditedValues<T, M>;
}
