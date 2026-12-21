/**
 * Shared implementation of the custom JSON error responses in api/responses/.
 *
 * Each file in api/responses/ re-exports one of the handlers below so Sails
 * registers it as res.badRequest(), res.unauthorized(), res.forbidden(),
 * res.notFound(), res.serverError() and res.badGateway(). Sails invokes the
 * handlers with `this.req` / `this.res` bound.
 */

import {
  ERROR_CODES,
  buildErrorBody,
  isErrorCode,
  isErrorDetails,
  type ErrorBody,
  type ErrorCode,
  type ErrorDetails,
} from './errors';

export interface ErrorLogger {
  error: (...args: unknown[]) => void;
}

interface SailsLogHost {
  log?: {
    error?: unknown;
  };
}

/** The subset of the Sails/Express request used by the error responses. */
export interface ErrorResponseRequest {
  method?: string;
  path?: string;
  url?: string;
  _sails?: SailsLogHost;
}

/** The subset of the Sails/Express response used by the error responses. */
export interface ErrorResponseResponse {
  headersSent?: boolean;
  status(code: number): ErrorResponseResponse;
  json(body: ErrorBody): unknown;
}

export interface ErrorResponseContext {
  req: ErrorResponseRequest;
  res: ErrorResponseResponse;
}

export type ErrorResponseHandler = (this: ErrorResponseContext, input?: unknown) => unknown;

export interface ErrorResponseSpec {
  status: number;
  code: ErrorCode;
  defaultMessage: string;
  /** Whether actions2 input-validation errors are recognised (badRequest only). */
  handlesValidation: boolean;
}

export const VALIDATION_FAILED_MESSAGE = 'The request contains invalid input.';

export const RESPONSE_SPECS = {
  badRequest: {
    status: 400,
    code: ERROR_CODES.VALIDATION_ERROR,
    defaultMessage: 'The request is invalid.',
    handlesValidation: true,
  },
  unauthorized: {
    status: 401,
    code: ERROR_CODES.UNAUTHENTICATED,
    defaultMessage: 'Authentication is required.',
    handlesValidation: false,
  },
  forbidden: {
    status: 403,
    code: ERROR_CODES.FORBIDDEN,
    defaultMessage: 'You do not have permission to perform this action.',
    handlesValidation: false,
  },
  notFound: {
    status: 404,
    code: ERROR_CODES.NOT_FOUND,
    defaultMessage: 'The requested resource was not found.',
    handlesValidation: false,
  },
  serverError: {
    status: 500,
    code: ERROR_CODES.SERVER_ERROR,
    defaultMessage: 'An unexpected error occurred.',
    handlesValidation: false,
  },
  badGateway: {
    status: 502,
    code: ERROR_CODES.UPSTREAM_ERROR,
    defaultMessage: 'An upstream service request failed.',
    handlesValidation: false,
  },
} as const satisfies Record<string, ErrorResponseSpec>;

interface NormalisedError {
  code: ErrorCode;
  message: string;
  details?: ErrorDetails;
}

interface ActionsValidationErrorLike {
  code?: unknown;
  problems?: unknown;
}

const ACTIONS2_VALIDATION_CODE = 'E_MISSING_OR_INVALID_PARAMS';

function nonEmpty(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length > 0 ? tr