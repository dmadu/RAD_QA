/**
 * 401 Unauthorized response with the standard error body.
 * Never includes token or header values.
 */
interface ResponseContext {
  res: {
    status: (code: number) => { json: (body: unknown) => unknown };
  };
}

function unauthorized(this: ResponseContext, message?: string): unknown {
  return this.res.status(401).json({
    error: {
      code: 'UNAUTHENTICATED',
      message: message || 'Authentication required.'
    }
  });
}

export = unauthorized;
