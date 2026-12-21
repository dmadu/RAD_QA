/**
 * Route Mappings
 *
 * Blueprints are disabled; every route is declared explicitly here.
 */

module.exports.routes = {
  'GET /api/health': 'health/check',

  'GET /api/me': 'me/get',
};
