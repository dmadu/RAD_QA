import { ERROR_CODES, type ErrorCode } from '../lib/errors';
import { sendError, type ResponseContext } from '../lib/error-responses';

interface ForbiddenData {
  code?: ErrorCode;
  message?: string;
}

function isForbiddenData(value: unknown): value is ForbiddenData {
  return typeof value === 'object' && value !== null;
}

export = function forbidden(this: ResponseContext, data?: unknown): unknown {
  let code: ErrorCode = ERROR_CODES.FORBIDDEN;
  let message = 'You do not have permission to perform this action.';
  if (typeof data === 'string' && data) {
    message = data;
  } else if (isForbiddenData(data)) {
    if (data.code) code = data.code;
    if (typeof data.message === 'string' && data.message) message = data.message;
  }
  return sendError(this.res, 403, code, message);
};
