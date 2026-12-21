/**
 * Custom configuration (sails.config.custom).
 * Values come only from environment variables. Never hard-code secrets here.
 */
// @ts-check

const tenantId = process.env.ENTRA_TENANT_ID || '';
const apiClientId = process.env.ENTRA_API_CLIENT_ID || '';

module.exports.custom = {
  entra: {
    /** Entra ID (Azure AD) tenant GUID. */
    tenantId,
    /** Application (client) ID of the RAD API registration. */
    apiClientId,
    /** Expected token issuer (Entra v2 endpoint). */
    issuer: process.env.ENTRA_ISSUER || `https://login.microsoftonline.com/${tenantId}/v2.0`,
    /** Expected audience (App ID URI). */
    audience: `api://${apiClientId}`,
    /** Delegated scope required in the scp claim. */
    requiredScope: 'access_as_user',
    /**
     * Optional key set override (jose JWTVerifyGetKey). Tests inject a local
     * key set here. When undefined, the remote Entra JWKS is used.
     * @type {unknown}
     */
    jwks: undefined
  }
};
