/**
 * Route mappings
 * (sails.config.routes)
 *
 * Blueprints are disabled (see config/blueprints.js and .sailsrc), so this file
 * is the single source of truth for the HTTP surface of the API.
 *
 * Every future route MUST be declared here explicitly in the form:
 *   'VERB /api/...': '<resource>/<verb>'
 * e.g. 'GET /api/news/:id': 'news/find-one'
 *
 * Any request that does not match a route below is answered by
 * api/responses/not-found.ts with a 404 JSON body:
 *   { "error": { "code": "NOT_FOUND", "message": "..." } }
 */

module.exports.routes = {
  'GET /api/health': 'health/check',
};
