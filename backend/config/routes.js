// @ts-check
/**
 * Explicit routes only (blueprints are disabled).
 */
module.exports.routes = {
  'GET /api/health': 'health/check',
  'GET /api/me': 'me/get',
  'GET /api/me/graph': 'me/graph',
};
