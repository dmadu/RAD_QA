/**
 * Blueprint API configuration
 * (sails.config.blueprints)
 *
 * All blueprint routes are switched off. The blueprints hook is also disabled
 * in .sailsrc; this file is the explicit declaration that no automatic REST,
 * shortcut or action routes may ever be exposed by this API.
 *
 * Every route must be declared explicitly in config/routes.js.
 */

module.exports.blueprints = {
  /** Disable RESTful blueprint routes (GET /user, POST /user, GET /user/:id, ...). */
  rest: false,

  /** Disable shortcut blueprint routes (GET /user/create, GET /user/find, ...). */
  shortcuts: false,

  /** Disable automatic action routes (GET /<controller>/<action>). */
  actions: false,
};
