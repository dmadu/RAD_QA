/**
 * Direct Line token refresh client.
 *
 * Exchanges an active Direct Line token for a fresh one via
 * POST {baseUrl}/tokens/refresh with the supplied token as the Bearer credential.
 * Uses native fetch (Node 20). Never logs or embeds token values in errors.
 */

export interface DirectLineTokenResult {
  token: string;
  conversation_id: string;
  expires_in: number;
}

export interface RefreshDirectLineTokenOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export const DIRECT_LINE_DEFAULT_BASE_URL = 'https://directline.botframework.com/v3/directline';

/** Raised for any Direct Line upstream failure (network, non-2xx, invalid body). */
export class DirectLineRefreshError extends Error {
  public readonly code = 'UPSTREAM_ERROR' as const;
  public readonly status: number | undefined;

  public constructor(message: string, status?: number) {
    super(message);
    this.name = 'DirectLineRefreshError';
    this.status = status;
  }
}

export function isDirectLineRefreshError(err: unknown): err is DirectLineRefreshError {
  return err instanceof DirectLineRefreshError;
}

interface CustomConfigShape {
  directLine?: { baseUrl?: unknown; endpoint?: unknown };
  directLineBaseUrl?: unknown;
}

function resolveBaseUrl(explicit?: string): string {
  if (explicit && explicit.length > 0) {
    return explicit;
  }
  const holder = globalThis as unknown as {
    sails?: { config?: { custom?: CustomConfigShape } };
  };
  const custom = holder.sails?.config?.custom;
  const candidates: unknown[] = [
    custom?.directLine?.baseUrl,
    custom?.directLine?.endpoint,
    custom?.directLineBaseUrl,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.length > 0) {
      return candidate;
    }
  }
  return DIRECT_LINE_DEFAULT_BASE_URL;
}

export function buildRefreshUrl(baseUrl?: string): string {
  return `${resolveBaseUrl(baseUrl).replace(/\/+$/, '')}/tokens/refresh`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function refreshDirectLineToken(
  token: string,
  options: RefreshDirectLineTokenOptions = {},
): Promise<DirectLineTokenResult> {
  const fetchFn: typeof fetch = options.fetchImpl ?? globalThis.fetch;
  const url = buildRefreshUrl(options.baseUrl);

  let response: Response;
  try {
    response = await fetchFn(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    });
  } catch {
    throw new DirectLineRefreshError('Direct Line token refresh request failed');
  }

  if (!response.ok) {
    throw new DirectLineRefreshError(
      `Direct Line token refresh returned status ${response.status}`,
      response.status,
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new DirectLineRefreshError('Direct Line token refresh returned an invalid body', response.status);
  }

  if (!isRecord(body)) {
    throw new DirectLineRefreshError('Direct Line token refresh returned an invalid body', response.status);
  }

  const newToken = body.token;
  const conversationId = body.conversationId ?? body.conversation_id;
  const expiresIn = body.expires_in;

  if (
    typeof newToken !== 'string' ||
    newToken.length === 0 ||
    typeof conversationId !== 'string' ||
    conversationId.length === 0 ||
    typeof expiresIn !== 'number' ||
    !Number.isFinite(expiresIn)
  ) {
    throw new DirectLineRefreshError('Direct Line token refresh returned an invalid body', response.status);
  }

  return { token: newToken, conversation_id: conversationId, expires_in: expiresIn };
}
