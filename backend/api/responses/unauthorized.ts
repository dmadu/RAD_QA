import { ERROR_CODES } from '../lib/errors';
import { sendError, type ResponseContext } from '../lib/error-responses';

export = function unauthorized(this: ResponseContext, message?: unknown): unknown {
  const text = typeof message === 'string' && message ? message : 'Authentication required.';
  return sendError(this.res, 401, ERROR_CODES.UNAUTHENTICATED, text);
};
