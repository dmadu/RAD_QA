/**
 * POST /api/chat/token
 *
 * Issues a Direct Line token for the signed-in user. The Direct Line user id is
 * derived from the verified Entra oid ('dl_<oid>'), never from the request body.
 * The Direct Line secret is never returned or logged.
 */
import {
  DirectLineUpstreamError,
  generateToken,
  readDirectLineConfig,
  toDirectLineUserId,
} from '../../lib/direct-line';
import { getVerifiedOid } from '../../lib/request-identity';

interface ChatTokenResponse {
  token: string;
  conversation_id: string;
  expires_in: number;
}

interface ActionContext {
  req: unknown;
}

export = {
  friendlyName: 'Issue Direct Line token',

  description: 'Return a Direct Line token and conversation id for the authenticated user.',

  inputs: {},

  exits: {
    success: {
      description: 'Direct Line token issued.',
    },
    upstreamError: {
      description: 'Direct Line could not issue a token.',
      responseType: 'badGateway',
    },
  },

  fn: async function (this: ActionContext): Promise<ChatTokenResponse> {
    const oid = getVerifiedOid(this.req);
    if (oid === null) {
      // is-authenticated guarantees an identity; reaching here is a server bug.
      throw new Error('Authenticated request has no verified oid');
    }

    const config = readDirectLineConfig(sails.config.custom as unknown);

    try {
      const result = await generateToken(toDirectLineUserId(oid), config);
      return {
        token: result.token,
        conversation_id: result.conversationId,
        expires_in: result.expiresIn,
      };
    } catch (err: unknown) {
      if (err instanceof DirectLineUpstreamError) {
        sails.log.error('Direct Line token request failed', err.toLogMeta());
        throw 'upstreamError';
      }
      throw err;
    }
  },
};
