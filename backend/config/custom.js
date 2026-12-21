// @ts-check
/**
 * Custom config. Values come only from environment variables.
 */
const tenantId = process.env.ENTRA_TENANT_ID || '';
const apiClientId = process.env.ENTRA_API_CLIENT_ID || '';

module.exports.custom = {
  entra: {
    tenantId,
    apiClientId,
    // Server-side only. Never logged, returned or sent to the frontend.
    apiClientSecret: process.env.ENTRA_API_CLIENT_SECRET || '',
    authority: `https://login.microsoftonline.com/${tenantId}`,
    issuer: `https://login.microsoftonline.com/${tenantId}/v2.0`,
    audience: apiClientId ? [apiClientId, `api://${apiClientId}`] : [],
    jwksUri: `https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`,
    requiredScope: 'access_as_user',
    // Tests inject a local jose key set here.
    jwks: undefined,
  },
};
