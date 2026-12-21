/**
 * Shared route path constants and page labels for authenticated pages.
 *
 * Used by the primary navigation in AppLayout and by the breadcrumb mapping,
 * so path strings and page names are defined once.
 */
export const ROUTE_PATHS = {
  home: '/',
  dashboard: '/dashboard',
  proposals: '/proposals',
  fastTrack: '/fast-track',
  news: '/news',
  newsDetail: '/news/:id',
  tools: '/tools',
  knowledgeBase: '/knowledge-base',
} as const;

export type RoutePath = (typeof ROUTE_PATHS)[keyof typeof ROUTE_PATHS];

/** Page names, matching the labels used in the primary navigation. */
export const PAGE_LABELS = {
  dashboard: 'Dashboard',
  proposals: 'My Proposals',
  fastTrack: 'Fast Track',
  news: 'News',
  tools: 'Technology Tools',
  knowledgeBase: 'Knowledge Base',
} as const;

/** Static fallback label for the news detail page before a title is known. */
export const NEWS_DETAIL_FALLBACK_LABEL = 'News item';
