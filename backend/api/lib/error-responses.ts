import type { ErrorBody, ErrorCode } from './errors';

export interface JsonResponse {
  status(code: number): JsonResponse;
  json(body: unknown): unknown;
}

export interface ResponseContext {
  res: JsonResponse;
}

export function buildErrorBody(
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>,
): ErrorBody {
  const body: ErrorBody = { error: { code, message } };
  if (details) {
    body.error.details = details;
  }
  return body;
}

export function sendError(
  res: JsonResponse,
  status: number,
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>,
): unknown {
  return res.status(status).json(buildErrorBody(code, message, details));
}
