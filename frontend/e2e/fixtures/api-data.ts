import type { ApiUser } from './users';

const TS = '2024-06-01T09:00:00.000Z';

export const NEWS = [1, 2, 3].map((id) => ({
  id,
  title: `Research update ${id}`,
  description: `Summary of research news item ${id}.`,
  published_date: `2024-06-0${4 - id}T09:00:00.000Z`,
  created_date: TS,
}));

export const TOOLS = [1, 2].map((id) => ({
  id,
  name: `Research tool ${id}`,
  icon: `https://example.com/icons/tool-${id}.png`,
  link: `https://example.com/tools/${id}`,
  created_by: '00000000-0000-0000-0000-000000000002',
  created_date: TS,
  updated_by: '00000000-0000-0000-0000-000000000002',
  updated_date: TS,
}));

export const KNOWLEDGE_BASE = [
  { id: 1, name: 'Grant guidelines', is_chat: true, rss_feed: null },
  { id: 2, name: 'Ethics feed', is_chat: false, rss_feed: 'https://example.com/ethics.rss' },
].map((kb) => ({
  ...kb,
  created_by: '00000000-0000-0000-0000-000000000002',
  created_date: TS,
  updated_by: '00000000-0000-0000-0000-000000000002',
  updated_date: TS,
}));

export const NEWS_SOURCES = [
  {
    id: 1,
    rss_feed: 'https://example.com/news.rss',
    created_by: '00000000-0000-0000-0000-000000000002',
    created_date: TS,
    updated_by: '00000000-0000-0000-0000-000000000002',
    updated_date: TS,
  },
];

export const dashboardFor = (user: ApiUser) => ({ user, news: NEWS, tools: TOOLS });

export const errorBody = (code: string, message: string) => ({ error: { code, message } });
