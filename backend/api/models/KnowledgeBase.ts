export = {
  tableName: 'knowledge_base',
  attributes: {
    name: { type: 'string', required: true },
    is_chat: { type: 'boolean', defaultsTo: false },
    rss_feed: { type: 'string', isURL: true, allowNull: true },
    created_by: { model: 'user' },
    created_date: { type: 'ref', columnType: 'timestamptz' },
    updated_by: { model: 'user' },
    updated_date: { type: 'ref', columnType: 'timestamptz' },
  },
};
