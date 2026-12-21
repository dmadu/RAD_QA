import { UserRole, USER_ROLE_VALUES } from '../lib/roles';

export = {
  tableName: 'user',
  attributes: {
    id: { type: 'string', required: true },
    name: { type: 'string' },
    email: { type: 'string' },
    role: {
      type: 'string',
      isIn: [...USER_ROLE_VALUES],
      defaultsTo: UserRole.RAD_USER,
    },
    conversation_id: { type: 'string', allowNull: true },
    news_sources_created: { collection: 'newssource', via: 'created_by' },
    news_sources_updated: { collection: 'newssource', via: 'updated_by' },
    tools_created: { collection: 'tools', via: 'created_by' },
    tools_updated: { collection: 'tools', via: 'updated_by' },
    knowledge_base_created: { collection: 'knowledgebase', via: 'created_by' },
    knowledge_base_updated: { collection: 'knowledgebase', via: 'updated_by' },
  },
};
