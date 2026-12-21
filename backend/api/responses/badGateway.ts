import { ERROR_CODES } from '../lib/errors';
import { sendError, type ResponseContext } from '../lib/error-responses';

export = function badGateway(this: ResponseContext): unknown {
  return sendError(
    this.res,
    502,
    ERROR_CODES.UPSTREAM_ERROR,
    'An upstream service request failed.',
  );
};
