import {
  AuthError,
  ConfidentialClientApplication,
  InteractionRequiredAuthError,
  type AuthenticationResult,
  type OnBehalfOfRequest,
} from '@azure/msal-node';
import { ERROR_CODES } from './errors';

export const GRAPH_USER_READ_SCOPE = 'https://graph.microsoft.com/User.Read';
export const GRAPH_ME_URL = 'https://graph.microsoft.com/v1.0/me';

export type OboErrorCode = typeof ERROR_CODES.CONSENT_REQUIRED | typeof ERROR_CODES.UPSTREAM_ERROR;

export type OboResult =
  | { ok: true; accessToken: string }
  | { ok: false; code: OboErrorCode };

export interface OboClient {
  acquireTokenOnBehalfOf(
    request: OnBehalfOfRequest,
  ): Promise<Pick<AuthenticationResult, 'accessToken'> | null>;
}

export interface OboClientConfig {
  clientId: string;
  authority: string;
  clientSecret: string;
}

export type OboClientFactory = (config: OboClientConfig) => OboClient;

const defaultFactory: OboClientFactory = (config) =>
  new ConfidentialClientApplication({
    auth: {
      clientId: config.clientId,
      authority: config.authority,
      clientSecret: config.clientSecret,
    },
  });

let factory: OboClientFactory = defaultFactory;
let client: OboClient | null = null;

/** Test seam: replace the client factory and drop the cached client. */
export function setOboClientFactory(next: OboClientFactory): void {
  factory = next;
  client = null;
}

/** Test seam: restore the default factory and drop the cached client. */
export function resetOboClient(): void {
  factory = defaultFactory;
  client = null;
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readConfig(): OboClientConfig {
  const custom = sails.config.custom as unknown as { entra?: Record<string, unknown> };
  const entra = custom.entra ?? {};
  const tenantId = readString(entra.tenantId);
  const authority =
    readString(entra.authority) || `https://login.microsoftonline.com/${tenantId}`;
  return {
    clientId: readString(entra.apiClientId),
    authority,
    clientSecret: readString(entra.apiClientSecret),
  };
}

export function getOboClient(): OboClient {
  if (!client) {
    client = factory(readConfig());
  }
  return client;
}

const CONSENT_CODES = new Set(['interaction_required', 'consent_required']);

interface ErrorFields {
  errorCode: string;
  subError: string;
  errorMessage: string;
  correlationId: string;
}

function readErrorFields(err: unknown): ErrorFields {
  const obj = typeof err === 'object' && err !== null ? (err as Record<string, unknown>) : {};
  return {
    errorCode: readString(obj.errorCode),
    subError: readString(obj.subError),
    errorMessage: readString(obj.errorMessage),
    correlationId: readString(obj.correlationId),
  };
}

export function mapMsalError(err: unknown): OboErrorCode {
  if (err instanceof InteractionRequiredAuthError) {
    return ERROR_CODES.CONSENT_REQUIRED;
  }
  if (err instanceof AuthError || (typeof err === 'object' && err !== null)) {
    const f = readErrorFields(err);
    if (CONSENT_CODES.has(f.errorCode) || CONSENT_CODES.has(f.subError)) {
      return ERROR_CODES.CONSENT_REQUIRED;
    }
    if (f.errorMessage.includes('AADSTS65001')) {
      return ERROR_CODES.CONSENT_REQUIRED;
    }
  }
  return ERROR_CODES.UPSTREAM_ERROR;
}

export async function acquireOboToken(
  userAssertion: string,
  scopes: string[],
): Promise<OboResult> {
  try {
    const result = await getOboClient().acquireTokenOnBehalfOf({
      oboAssertion: userAssertion,
      scopes,
    });
    if (!result || !result.accessToken) {
      sails.log.warn('OBO token exchange returned no token (code=UPSTREAM_ERROR)');
      return { ok: false, code: ERROR_CODES.UPSTREAM_ERROR };
    }
    return { ok: true, accessToken: result.accessToken };
  } catch (err: unknown) {
    const code = mapMsalError(err);
    const f = readErrorFields(err);
    sails.log.warn(
      `OBO token exchange failed (code=${code}, msalCode=${f.errorCode || 'unknown'}, correlationId=${f.correlationId || 'n/a'})`,
    );
    return { ok: false, code };
  }
}
