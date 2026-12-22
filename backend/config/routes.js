/**
 * Route Mappings
 * (sails.config.routes)
 *
 * Every route is declared explicitly. Blueprints (rest, shortcuts, actions)
 * are disabled in config/blueprints.js.
 */

module.exports.routes = {
  // Health (public)
  'GET /api/health': 'health/check',

  // Current user
  'GET /api/me': 'me/get',
  'PUT /api/me/conversation': 'me/update-conversation',
  'GET /api/me/graph': 'me/graph',

  // Dashboard
  'GET /api/dashboard': 'dashboard/get',

  // Copilot chat (Direct Line)
  'POST /api/chat/token': 'chat/create-token',
  'POST /api/chat/token/refresh': 'chat/refresh-token',

  // News
  'GET /api/news': 'news/list',
  'GET /api/news/:id': 'news/get',

  // News sources
  'GET /api/news-sources': 'news-sources/list',
  'POST /api/news-sources': 'news-sources/create',
  'PATCH /api/news-sources/:id': 'news-sources/update',
  'DELETE /api/news-sources/:id': 'news-sources/destroy',
};
