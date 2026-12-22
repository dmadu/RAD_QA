/**
 * Route Mappings
 * (sails.config.routes)
 *
 * Blueprints (rest, shortcuts, actions) are disabled; every route is declared
 * explicitly here as 'VERB /api/...': '<resource>/<verb>'.
 */

/** @type {Record<string, string>} */
const routes = {
  'GET /api/health': 'health/check',

  'GET /api/me': 'me/get',
  'PUT /api/me/conversation': 'me/update-conversation',

  'POST /api/chat/token': 'chat/create-token',
  'POST /api/chat/token/refresh': 'chat/refresh-token',
};

module.exports.routes = routes;
