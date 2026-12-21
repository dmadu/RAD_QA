// @ts-check
/**
 * Policy mappings. Every action requires a valid Entra Bearer token
 * except the public health check.
 */
module.exports.policies = {
  '*': 'is-authenticated',
  'health/check': true
};
