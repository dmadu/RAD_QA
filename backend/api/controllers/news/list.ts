/**
 * news/list
 *
 * GET /api/news
 * Returns every News record as a bare array ordered by published_date DESC.
 * Any authenticated user may call this action (is-authenticated via '*').
 */
export = {
  friendlyName: 'List news',

  description: 'Return all news items ordered by published date, newest first.',

  inputs: {},

  exits: {
    success: {
      description: 'A bare array of news items ordered by published_date DESC.',
    },
  },

  fn: async function () {
    const news = await News.find().sort('published_date DESC');
    return news;
  },
};
