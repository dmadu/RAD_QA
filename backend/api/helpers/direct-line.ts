/**
 * Sails helper wrapper around api/lib/direct-line.ts.
 *
 * Usage:
 *   await sails.helpers.directLine.with({ operation: 'generate', userId: 'dl_<oid>' });
 *   await sails.helpers.directLine.with({ operation: 'refresh', token });
 *
 * The named generateToken/refreshToken functions live in api/lib/direct-line.ts
 * so that this file remains a single valid helper definition for Sails' loader.
 */
import {
  DirectLineToken,
  DirectLineUpstreamError,
  generateToken,
  readDirectLineConfig,
  refreshToken,
} from '../lib/direct-line';

interface DirectLineHelperInputs {
  operation: 'generate' | 'refresh';
  userId?: string;
  token?: string;
}

export = {
  friendlyName: 'Direct Line token',

  description: 'Generate or refresh a Direct Line token. The secret is read from sails.config.custom.directLine.',

  inputs: {
    operation: {
      type: 'string',
      required: true,
      isIn: ['generate', 'refresh'],
    },
    userId: {
      type: 'string',
      description: 'Direct Line user id (dl_<oid>), required for generate.',
    },
    token: {
      type: 'string',
      description: 'Existing Direct Line token, required for refresh.',
    },
  },

  exits: {
    success: {
      outputFriendlyName: 'Direct Line token',
      outputType: 'ref',
    },
    upstreamError: {
      description: 'Direct Line returned an error, an invalid body, or could not be reached.',
    },
  },

  fn: async function (inputs: DirectLineHelperInputs): Promise<DirectLineToken> {
    const config = readDirectLineConfig(sails.config.custom as unknown);
    try {
      if (inputs.operation === 'generate') {
        if (!inputs.userId) {
          throw new Error('userId is required for Direct Line token generation');
        }
        return await generateToken(inputs.userId, config);
      }
      if (!inputs.token) {
        throw new Error('token is required for Direct Line token refresh');
      }
      return await refreshToken(inputs.token, { endpoint: config.endpoint });
    } catch (err: unknown) {
      if (err instanceof DirectLineUpstreamError) {
        sails.log.error('Direct Line upstream failure', err.toLogMeta());
        throw 'upstreamError';
      }
      throw err;
    }
  },
};
