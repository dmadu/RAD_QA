/**
 * news/get
 *
 * GET /api/news/:id
 * Returns a single News record, or 404 NOT_FOUND when no record matches.
 * Any authenticated user may call this action (is-authenticated via '*').
 */
export = {
  friendlyName: 'Get news item',

  description: 'Return a single news item by id.',

  inputs: {
    id: {
      type: 'number',
      required: true,
      description: 'The id of the news item to return.',
    },
  },

  exits: {
    success: {
      description: 'The matching news item.',
    },
    notFound: {
      description: 'No news item exists with the given id.',
      responseType: 'notFound',
    },
  },

  fn: async function ({ id }: { id: number }) {
    const item = await News.findOne({ id });

    if (!item) {
      throw { notFound: 'News item not found' };
    }

    return item;
  },
};
