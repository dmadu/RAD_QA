import { acquireOboToken, type OboResult } from '../lib/obo';

interface Inputs {
  userAssertion: string;
  scopes: string[];
}

export = {
  friendlyName: 'Acquire OBO token',

  description:
    'Exchange the caller access token for a downstream token (On-Behalf-Of). Uses one lazily created ConfidentialClientApplication.',

  inputs: {
    userAssertion: { type: 'string', required: true },
    scopes: {
      type: 'ref',
      required: true,
      custom: (value: unknown): boolean =>
        Array.isArray(value) && value.length > 0 && value.every((s) => typeof s === 'string'),
    },
  },

  exits: {
    success: { description: 'Typed OBO result (success or failure code).' },
  },

  fn: async function (inputs: Inputs): Promise<OboResult> {
    return acquireOboToken(inputs.userAssertion, inputs.scopes);
  },
};
