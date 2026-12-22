/**
 * Plain Direct Line token logic, kept separate from the Sails helper wrapper
 * (api/helpers/direct-line.ts) in the same way api/lib/obo.ts is separated
 * from api/helpers/acquire-obo-token.ts.
 *
 * Security rules for this module:
 * - The Direct Line secret and any issued token are never logged, never put
 *   into error messages, and never returned except as the normalized token.
 * - Raw upstream bodies are never logged or attached to errors.
 */

export const DEFAULT_DIRECT_LINE_ENDPOINT = 'https://directline.botframework.com';

/** Used when Direct Line omits expires_in. Direct Line tokens last 60 minutes. */
export const DEFAULT_DIRECT_LINE_EXPIRES_IN = 3600;

const REQUEST_TIMEOUT_MS = 10_000;

export interface DirectLineConfig {
  secret: string;
  endpoint: string;
}

export interface DirectLineToken {
  token: string;
  conversationId: string;
  expiresIn: number;
}

export type DirectLineOperation = 'generate' | 'refresh';

export type DirectLineFailureReason = 'http_status' | 'network' | 'invalid_response';

/** Shape of the Direct Line token JSON (only the fields we use). */
interface DirectLineTokenResponse {
  token: string;
  conversationId: string;
  expires_in?: number;
}

/**
 * Raised for every upstream Direct Line failure. Carries only safe metadata
 * (operation, HTTP status, reason). Mapped by actions to the badGateway
 * response, i.e. the standard UPSTREAM_ERROR error body.
 */
export class DirectLineUpstreamError extends Error {
  public readonly code = 'UPSTREAM_ERROR' as const;
  public readonly operation: DirectLineOperation;
  public readonly reason: DirectLineFailureReason;
  public readonly status: number | undefined;

  public constructor(
    operation: DirectLineOperation,
    reason: DirectLineFailureReason,
    status?: number,
  ) {
    super(
      `Direct Line token ${operation} failed (${reason}${
        status === undefined ? '' : `, status ${status}`
      })`,
    );
    this.name = 'DirectLineUpstreamError';
    this.operation = operation;
    this.reason = reason;
    this.status = status;
  }

  /** Metadata that is safe to pass to sails.log. */
  public toLogMeta(): { operation: DirectLineOperation; reason: DirectLineFailureReason; status?: number } {
    return this.status === undefined
      ? { operation: this.operation, reason: this.reason }
      : { operation: this.operation, reason: this.reason, status: this.status };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeEndpoint(endpoint: string | undefined): string {
  const trimmed = (endpoint ?? '').trim();
  const base = trimmed === '' ? DEFAULT_DIRECT_LINE_ENDPOINT : trimmed;
  return base.replace(/\/+$/, '');
}

/**
 * Reads and validates the directLine block of sails.config.custom.
 * Accepts unknown so callers do not depend on how the custom config is typed.
 */
export function readDirectLineConfig(custom: unknown): DirectLineConfig {
  const block = isRecord(custom) ? custom.directLine : undefined;
  const secret = isRecord(block) && typeof block.secret === 'string' ? block.secret : '';
  const endpoint = isRecord(block) && typeof block.endpoint === 'string' ? block.endpoint : undefined;
  return { secret, endpoint: normalizeEndpoint(endpoint) };
}

/** Runtime validation of the Direct Line token response JSON. */
export function isDirectLineTokenResponse(body: unknown): body is DirectLineTokenResponse {
  if (!isRecord(body)) {
    return false;
  }
  if (typeof body.token !== 'string' || body.token === '') {
    return false;
  }
  if (typeof body.conversationId !== 'string' || body.conversationId === '') {
    return false;
  }
  if (body.expires_in !== undefined && typeof body.expires_in !== 'number') {
    return false;
  }
  return true;
}

function normalize(body: DirectLineTokenResponse): DirectLineToken {
  const expiresIn =
    typeof body.expires_in === 'number' && Number.isFinite(body.expires_in) && body.expires_in > 0
      ? Math.floor(body.expires_in)
      : DEFAULT_DIRECT_LINE_EXPIRES_IN;
  return { token: body.token, conversationId: body.conversationId, expiresIn };
}

async function postTokenRequest(
  operation: DirectLineOperation,
  url: string,
  bearer: string,
  body: string | undefined,
): Promise<DirectLineToken> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${bearer}`,
    Accept: 'application/json',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    // Resolve fetch at call time so tests can stub globalThis.fetch.
    response = await globalThis.fetch(url, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    // Deliberately discard the underlying error: it may echo request details.
    throw new DirectLineUpstreamError(operation, 'network');
  }

  if (!response.ok) {
    throw new DirectLineUpstreamError(operation, 'http_status', response.status);
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new DirectLineUpstreamError(operation, 'invalid_response', response.status);
  }

  if (!isDirectLineTokenResponse(json)) {
    throw new DirectLineUpstreamError(operation, 'invalid_response', response.status);
  }

  return normalize(json);
}

/**
 * Builds the Direct Line user id from a verified Entra object id.
 * The id must never come from client input.
 */
export function toDirectLineUserId(oid: string): string {
  return `dl_${oid}`;
}

/**
 * POST {endpoint}/v3/directline/tokens/generate using the Direct Line secret.
 */
export async function generateToken(userId: string, config: DirectLineConfig): Promise<DirectLineToken> {
  if (config.secret === '') {
    // Misconfiguration, not an upstream failure: surfaces as a 500.
    throw new Error('Direct Line secret is not configured');
  }
  const url = `${normalizeEndpoint(config.endpoint)}/v3/directline/tokens/generate`;
  return postTokenRequest('generate', url, config.secret, JSON.stringify({ user: { id: userId } }));
}

/**
 * POST {endpoint}/v3/directline/tokens/refresh using the token being refreshed.
 */
export async function refreshToken(
  token: string,
  options: { endpoint?: string } = {},
): Promise<DirectLineToken> {
  const url = `${normalizeEndpoint(options.endpoint)}/v3/directline/tokens/refresh`;
  return postTokenRequest('refresh', url, token, undefined);
}
