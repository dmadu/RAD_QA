// @ts-check
/**
 * Custom configuration (sails.config.custom).
 *
 * All values come from environment variables. Secrets must never be logged,
 * returned in responses or exposed to the frontend.
 */

const tenantId = process.env.ENTRA_TENANT_ID || '';
const apiClientId = process.env.ENTRA_API_CLIENT_ID || '';

module.exports.custom = {
  entra: {
    tenantId,
    apiClientId,
    clientSecret: process.env.ENTRA_API_CLIENT_SECRET || '',
    audience: process.env.ENTRA_API_AUDIENCE || (apiClientId ? `api://${apiClientId}` : ''),
    issuer: tenantId ? `https://login.microsoftonline.com/${tenantId}/v2.0` : '',
    jwksUri: tenantId ? `https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys` : '',
    requiredScope: 'access_as_user',
    // Tests inject a local jose key set here.
    jwks: undefined,
  },

  graph: {
    baseUrl: process.env.GRAPH_BASE_URL || 'https://graph.microsoft.com/v1.0',
    scopes: ['https://graph.microsoft.com/User.Read'],
  },

  directLine: {
    // Read only from backend env; never logged or returned.
    secret: process.env.DIRECT_LINE_SECRET || '',
    endpoint: (process.env.DIRECT_LINE_ENDPOINT || 'https://directline.botframework.com').replace(/\/+$/, ''),
  },
};
