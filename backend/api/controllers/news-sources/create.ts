import { getActingUserId } from '../../lib/acting-user';
import { applyAuditFields } from '../../lib/audit-fields';
import {
  DUPLICATE_RSS_FEED_MESSAGE,
  getNewsSourceModel,
  NewsSourceRecord,
} from '../../lib/news-source-model';

interface ActionContext {
  req: unknown;
}

interface CreateInputs {
  rss_feed: string;
}

export = {
  friendlyName: 'Create news source',

  description: 'Create a NewsSource (SUPER_ADMIN only). Audit fields are server-populated.',

  inputs: {
    rss_feed: {
      type: 'string',
      required: true,
      isURL: true,
      description: 'RSS feed URL.',
    },
  },

  exits: {
    success: {
      statusCode: 201,
      description: 'The created news source.',
    },
    invalid: {
      responseType: 'badRequest',
      description: 'The values were invalid (e.g. duplicate rss_feed).',
    },
  },

  fn: async function (this: ActionContext, inputs: CreateInputs): Promise<NewsSourceRecord> {
    const userId = getActingUserId(this.req);
    const values = await applyAuditFields({ rss_feed: inputs.rss_feed }, userId, 'create');

    return await getNewsSourceModel()
      .create(values)
      .intercept('E_UNIQUE', () => ({ invalid: DUPLICATE_RSS_FEED_MESSAGE }))
      .fetch();
  },
};
