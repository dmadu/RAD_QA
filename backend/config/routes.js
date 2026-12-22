/**
 * Route mappings.
 *
 * Blueprints are disabled; every route is declared explicitly here.
 */

module.exports.routes = {
  'GET /api/health': 'health/check',

  'GET /api/me': 'me/get',
  'PUT /api/me/conversation': 'me/update-conversation',
  'GET /api/me/graph': 'me/graph',

  'GET /api/dashboard': 'dashboard/get',

  'POST /api/chat/token': 'chat/token',
  'POST /api/chat/token/refresh': 'chat/refresh-token',

  'GET /api/news': 'news/list',
  'GET /api/news/:id': 'news/get',

  'GET /api/news-sources': 'news-sources/list',
  'POST /api/news-sources': 'news-sources/create',
  'PATCH /api/news-sources/:id': 'news-sources/update',
  'DELETE /api/news-sources/:id': 'news-sources/destroy',

  'GET /api/tools': 'tools/list',
  'POST /api/tools': 'tools/create',
  'PATCH /api/tools/:id': 'tools/update',
  'DELETE /api/tools/:id': 'tools/destroy',

  'GET /api/knowledge-base': 'knowledge-base/list',
  'POST /api/knowledge-base': 'knowledge-base/create',
  'PATCH /api/knowledge-base/:id': 'knowledge-base/update',
  'DELETE /api/knowledge-base/:id': 'knowledge-base/destroy',
};
