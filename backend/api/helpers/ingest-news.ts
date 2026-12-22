import { ingestNews, type IngestSummary } from '../lib/news-ingestion';

module.exports = {
  friendlyName: 'Ingest news',

  description:
    'Fetch every configured NewsSource RSS feed and store new items in the News table, ' +
    'skipping duplicate (title, published_date) pairs and isolating failures per feed.',

  inputs: {},

  exits: {
    success: {
      description: 'Ingestion finished; returns { feedsProcessed, itemsInserted, failures }.',
    },
  },

  fn: async function (): Promise<IngestSummary> {
    return ingestNews();
  },
};
