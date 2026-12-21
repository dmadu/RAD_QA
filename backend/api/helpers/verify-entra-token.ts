import { verifyEntraAccessToken } from '../lib/entra-token';
import type { EntraConfig } from '../lib/entra-token';
import type { EntraIdentity } from '../../types/entra';

interface SailsWithEntra {
  config: { custom: { entra: EntraConfig } };
}

interface Exits {
  success: (identity: EntraIdentity) => void;
  invalidToken: () => void;
}

export = {
  friendlyName: 'Verify Entra token',

  description: 'Verify an Entra ID access token and return the caller identity.',

  sync: false,

  inputs: {
    token: {
      type: 'string',
      required: true,
      description: 'Raw Bearer access token. Never logged.'
    }
  },

  exits: {
    success: {
      description: 'Token is valid; returns { oid, name, email }.'
    },
    invalidToken: {
      description: 'Token failed signature, claim or scope checks.'
    }
  },

  fn: async function (inputs: { token: string }, exits: Exits): Promise<void> {
    const app = (globalThis as unknown as { sails: SailsWithEntra }).sails;
    const identity = await verifyEntraAccessToken(inputs.token, app.config.custom.entra);
    if (!identity) {
      return exits.invalidToken();
    }
    return exits.success(identity);
  }
};
