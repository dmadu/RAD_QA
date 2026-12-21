export = {
  tableName: 'tools',
  attributes: {
    name: { type: 'string', required: true },
    icon: { type: 'string', required: true },
    link: { type: 'string', required: true, isURL: true },
    created_by: { model: 'user' },
    created_date: { type: 'ref', columnType: 'timestamptz' },
    updated_by: { model: 'user' },
    updated_date: { type: 'ref', columnType: 'timestamptz' },
  },
};
