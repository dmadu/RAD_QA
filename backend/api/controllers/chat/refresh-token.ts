import {
  isDirectLineRefreshError,
  refreshDirectLineToken,
  type DirectLineTokenResult,
} from '../../lib/direct-line-refresh';

interface RefreshTokenInputs {
  token: string;
}

interface RefreshTokenExits {
  success: (result: DirectLineTokenResult) => unknown;
  upstreamError: (message: string) => unknown;
}

module.exports = {
  friendlyName: 'Refresh chat token',

  description: 'Exchange an active Direct Line token for a fresh one.',

  inputs: {
    token: {
      type: 'string',
      required: true,
      minLength: 1,
      description: 'The active Direct Line token to refresh.',
    },
  },

  exits: {
    success: {
      description: 'A fresh Direct Line token was issued.',
    },
    upstreamError: {
      description: 'Direct Line failed to refresh the token.',
      responseType: 'badGateway',
    },
  },

  fn: async function (inputs: RefreshTokenInputs, exits: RefreshTokenExits): Promise<unknown> {
    let result: DirectLineTokenResult;
    try {
      result = await refreshDirectLineToken(inputs.token);
    } catch (err: unknown) {
      if (isDirectLineRefreshError(err)) {
        return exits.upstreamError('Unable to refresh the chat token');
      }
      throw err;
    }

    return exits.success({
      token: result.token,
      conversation_id: result.conversation_id,
      expires_in: result.expires_in,
    });
  },
};
