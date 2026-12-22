import { getNewsSourceModel, NewsSourceRecord } from '../../lib/news-source-model';

export = {
  friendlyName: 'List news sources',

  description: 'Return all news sources ordered by id ascending.',

  inputs: {},

  exits: {
    success: {
      description: 'Bare JSON array of NewsSource records.',
    },
  },

  fn: async function (): Promise<NewsSourceRecord[]> {
    return await getNewsSourceModel().find().sort('id ASC');
  },
};
