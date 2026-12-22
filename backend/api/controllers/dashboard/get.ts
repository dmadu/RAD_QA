/**
 * GET /api/dashboard
 *
 * Returns the current (upserted) user, the latest 10 news items (newest first)
 * and all tools (name ascending). Protected by the is-authenticated policy ('*').
 */

interface AuthenticatedRequest {
  user?: unknown;
}

module.exports = {
  friendlyName: 'Get dashboard',

  description: 'Return the current user, the latest 10 news items and all tools.',

  inputs: {},

  exits: {
    success: {
      description: 'Dashboard data returned.',
    },
    unauthorized: {
      description: 'The request is not authenticated.',
      responseType: 'unauthorized',
    },
  },

  fn: async function (this: { req: AuthenticatedRequest }) {
    const claims = this.req.user;
    if (!claims) {
      throw 'unauthorized';
    }

    // Same identity hand-off as GET /api/me.
    const user = await sails.helpers.upsertCurrentUser.with({ claims });

    const [news, tools] = await Promise.all([
      News.find().sort('published_date DESC').limit(10),
      Tools.find().sort('name ASC'),
    ]);

    return { user, news, tools };
  },
};
