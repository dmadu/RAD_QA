// @ts-check
/**
 * Policy Mappings
 * (sails.config.policies)
 *
 * The API is stateless: every action requires a valid Entra Bearer token
 * (is-authenticated) except the public health check.
 *
 * https://sailsjs.com/docs/concepts/policies
 */

module.exports.policies = {
  // Every action requires a valid Entra access token by default.
  '*': 'is-authenticated',

  // Public liveness endpoint.
  'health/check': true,

  /*
   * SUPER_ADMIN management pattern
   * ------------------------------
   * Management (create/update/destroy) actions must run is-authenticated
   * first (sets req.identity) and then is-super-admin (loads the User row by
   * req.identity.oid, requires role SUPER_ADMIN from the database and sets
   * req.currentUser).
   *
   * These entries are intentionally commented out until the corresponding
   * actions exist, so Sails lifts without policy warnings. Uncomment each
   * block in the phase that adds the actions:
   *
   * 'news-sources/create': ['is-authenticated', 'is-super-admin'],
   * 'news-sources/update': ['is-authenticated', 'is-super-admin'],
   * 'news-sources/destroy': ['is-authenticated', 'is-super-admin'],
   *
   * 'tools/create': ['is-authenticated', 'is-super-admin'],
   * 'tools/update': ['is-authenticated', 'is-super-admin'],
   * 'tools/destroy': ['is-authenticated', 'is-super-admin'],
   *
   * 'knowledge-base/create': ['is-authenticated', 'is-super-admin'],
   * 'knowledge-base/update': ['is-authenticated', 'is-super-admin'],
   * 'knowledge-base/destroy': ['is-authenticated', 'is-super-admin'],
   *
   * SUPER_ADMIN is granted only by a manual SQL UPDATE; see
   * backend/README.md "Granting SUPER_ADMIN".
   */
};
