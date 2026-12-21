export = {
  tableName: 'news',
  attributes: {
    title: { type: 'string', required: true },
    description: { type: 'string', columnType: 'text' },
    published_date: { type: 'ref', columnType: 'timestamptz', required: true },
    created_date: { type: 'ref', columnType: 'timestamptz' },
  },
};
