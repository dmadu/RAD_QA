/**
 * Route Mappings
 * (sails.config.routes)
 *
 * Blueprints are disabled; every route is declared explicitly here and
 * targets an actions2 action as '<resource>/<verb>'.
 */

/** @type {Record<string, string>} */
const routes = {
  // Health (public)
  'GET /api/health': 'health/check',

  // Current user
  'GET /api/me': 'me/get',
  'PUT /api/me/conversation': 'me/update-conversation',
  'GET /api/me/graph': 'me/graph',

  // Dashboard
  'GET /api/dashboard': 'dashboard/get',

  // Copilot chat (Direct Line)
  'POST /api/chat/token': 'chat/token',
  'POST /api/chat/token/refresh': 'chat/refresh-token',

  // News (read-only, any authenticated user)
  'GET /api/news': 'news/list',
  'GET /api/news/:id': 'news/get',

  // News sources (SUPER_ADMIN for create/update/destroy)
  'GET /api/news-sources': 'news-sources/list',
  'POST /api/news-sources': 'news-sources/create',
  'PATCH /api/news-sources/:id': 'news-sources/update',
  'DELETE /api/news-sources/:id': 'news-sources/destroy',

  // Tools
  'GET /api/tools': 'tools/list',
  'POST /api/tools': 'tools/create',
  'PATCH /api/tools/:id': 'tools/update',
  'DELETE /api/tools/:id': 'tools/destroy',

  // Knowledge base
  'GET /api/knowledge-base': 'knowledge-base/list',
  'POST /api/knowledge-base': 'knowledge-base/create',
  'PATCH /api/knowledge-base/:id': 'knowledge-base/update',
  'DELETE /api/knowledge-base/:id': 'knowledge-base/destroy',
};

module.exports.routes = routes;
