/**
 * Error codes and the standard error body used by every API error response.
 *
 * Body shape (the single error envelope for the whole API):
 *   { "error": { "code": ErrorCode, "message": string, "details"?: object } }
 *
 * This is a plain TypeScript module: it must not reference any Sails globals so
 * it can be used from responses, actions, policies, helpers and unit tests.
 */

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  UPSTREAM_ERROR: 'UPSTREAM_ERROR',
  CONSENT_REQUIRED: 'CONSENT_REQUIRED',
  SERVER_ERROR: 'SERVER_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export const VALIDATION_ERROR: ErrorCode = ERROR_CODES.VALIDATION_ERROR;
export const UNAUTHENTICATED: ErrorCode = ERROR_CODES.UNAUTHENTICATED;
export const FORBIDDEN: ErrorCode = ERROR_CODES.FORBIDDEN;
export const NOT_FOUND: ErrorCode = ERROR_CODES.NOT_FOUND;
export const UPSTREAM_ERROR: ErrorCode = ERROR_CODES.UPSTREAM_ERROR;
export const CONSENT_REQUIRED: ErrorCode = ERROR_CODES.CONSENT_REQUIRED;
export const SERVER_ERROR: ErrorCode = ERROR_CODES.SERVER_ERROR;

/** All valid error codes as a read-only list. */
export const ERROR_CODE_VALUES: readonly ErrorCode[] = Object.values(ERROR_CODES);

/** Free-form, JSON-serialisable details object attached to an error. */
export type ErrorDetails = Record<string, unknown>;

export interface ErrorPayload {
  code: ErrorCode;
  message: string;
  details?: ErrorDetails;
}

export interface ErrorBody {
  error: ErrorPayload;
}

/**
 * Optional argument accepted by every custom error response
 * (res.badRequest(), res.notFound(), ...), alongside a plain message string.
 */
export interface ErrorResponseOptions {
  message?: string;
  details?: ErrorDetails;
  code?: ErrorCode;
}

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && (ERROR_CODE_VALUES as readonly string[]).includes(value);
}

/** True only for plain objects (not arrays, Errors, Dates, class instances or null). */
export function isErrorDetails(value: unknown): value is ErrorDetails {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Build the standard error body. `details` is included only when it is a
 * plain object; anything else is dropped.
 */
export function buildErrorBody(code: ErrorCode, message: string, details?: ErrorDetails): ErrorBody {
  const payload: ErrorPayload = { code, message };
  if (isErrorDetails(details)) {
    payload.details = details;
  }
  return { error: payload };
}
