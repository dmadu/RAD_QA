export = {
  tableName: 'news_source',
  attributes: {
    rss_feed: { type: 'string', required: true, isURL: true, unique: true },
    created_by: { model: 'user' },
    created_date: { type: 'ref', columnType: 'timestamptz' },
    updated_by: { model: 'user' },
    updated_date: { type: 'ref', columnType: 'timestamptz' },
  },
};
