import { extractBearerToken } from '../../lib/entra-token';
import { ERROR_CODES } from '../../lib/errors';
import { GRAPH_ME_URL, GRAPH_USER_READ_SCOPE, type OboResult } from '../../lib/obo';

interface ActionContext {
  req: { headers: { authorization?: string } };
}

interface Exits {
  success(data: unknown): unknown;
  consentRequired(data: { code: string; message: string }): unknown;
  upstreamError(): unknown;
}

interface OboHelpers {
  acquireOboToken: {
    with(inputs: { userAssertion: string; scopes: string[] }): Promise<OboResult>;
  };
}

export = {
  friendlyName: 'Get Graph me',

  description: 'Return Microsoft Graph /me for the caller via On-Behalf-Of.',

  inputs: {},

  exits: {
    success: { statusCode: 200 },
    consentRequired: { responseType: 'forbidden' },
    upstreamError: { responseType: 'badGateway' },
  },

  fn: async function (this: ActionContext, _inputs: Record<string, never>, exits: Exits) {
    const userToken = extractBearerToken(this.req.headers.authorization);
    if (!userToken) {
      throw new Error('Bearer token missing on authenticated request');
    }

    const helpers = sails.helpers as unknown as OboHelpers;
    const obo = await helpers.acquireOboToken.with({
      userAssertion: userToken,
      scopes: [GRAPH_USER_READ_SCOPE],
    });

    if (!obo.ok) {
      if (obo.code === ERROR_CODES.CONSENT_REQUIRED) {
        return exits.consentRequired({
          code: ERROR_CODES.CONSENT_REQUIRED,
          message: 'Additional consent is required to access Microsoft Graph.',
        });
      }
      return exits.upstreamError();
    }

    let response: Response;
    try {
      response = await fetch(GRAPH_ME_URL, {
        method: 'GET',
        headers: { Authorization: `Bearer ${obo.accessToken}`, Accept: 'application/json' },
      });
    } catch {
      sails.log.warn('Graph /me request failed (code=UPSTREAM_ERROR, reason=network)');
      return exits.upstreamError();
    }

    if (!response.ok) {
      const requestId = response.headers.get('request-id') ?? 'n/a';
      sails.log.warn(
        `Graph /me returned ${response.status} (code=UPSTREAM_ERROR, requestId=${requestId})`,
      );
      return exits.upstreamError();
    }

    const body: unknown = await response.json();
    return exits.success(body);
  },
};
