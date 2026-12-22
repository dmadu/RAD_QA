// @ts-check
/**
 * Route Mappings
 *
 * Blueprints (rest, shortcuts, actions) are disabled; every route is declared
 * explicitly here as 'VERB /api/...': '<resource>/<verb>'.
 */

module.exports.routes = {
  'GET /api/health': 'health/check',

  'GET /api/me': 'me/get',
  'GET /api/me/graph': 'me/graph',

  'POST /api/chat/token': 'chat/token',
};
