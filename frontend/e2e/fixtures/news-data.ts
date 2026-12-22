/**
 * Phase 5 news fixtures for the E2E accessibility suite.
 *
 * Field names follow the model attribute names (snake_case), matching the API
 * conventions in docs/ARCHITECTURE.md.
 */

export interface NewsItemFixture {
  id: number;
  title: string;
  description: string;
  published_date: string;
  created_date: string;
}

export interface NewsSourceFixture {
  id: number;
  rss_feed: string;
  created_by: string;
  created_date: string;
  updated_by: string;
  updated_date: string;
}

export interface MockUserFixture {
  id: string;
  name: string;
  email: string;
  role: 'RAD_USER' | 'SUPER_ADMIN';
  conversation_id: string | null;
}

export interface ToolFixture {
  id: number;
  name: string;
  icon: string;
  link: string;
  created_by: string;
  created_date: string;
  updated_by: string;
  updated_date: string;
}

export interface DashboardFixture {
  user: MockUserFixture;
  news: NewsItemFixture[];
  tools: ToolFixture[];
}

export interface ApiErrorBody {
  error: {
    code:
      | 'VALIDATION_ERROR'
      | 'UNAUTHENTICATED'
      | 'FORBIDDEN'
      | 'NOT_FOUND'
      | 'UPSTREAM_ERROR'
      | 'CONSENT_REQUIRED'
      | 'SERVER_ERROR';
    message: string;
    details?: Record<string, unknown>;
  };
}

const LONG_WORDS =
  'Research administration update covering grant lifecycle compliance obligations, ethics approvals, partner agreements and reporting deadlines';

/** Long title (well over 200 chars) used to verify layout and audits with long content. */
export const LONG_NEWS_TITLE = `${LONG_WORDS} ${LONG_WORDS}`;

/** Long description containing an unbroken token to stress wrapping. */
export const LONG_NEWS_DESCRIPTION = `${Array.from({ length: 12 }, () => LONG_WORDS).join('. ')}. ${'Supercalifragilistic'.repeat(8)}.`;

export const E2E_RAD_USER: MockUserFixture = {
  id: '00000000-0000-0000-0000-00000000e2e1',
  name: 'E2E Rad User',
  email: 'rad.user@e2e.test',
  role: 'RAD_USER',
  conversation_id: null,
};

export const E2E_SUPER_ADMIN: MockUserFixture = {
  id: '00000000-0000-0000-0000-00000000e2e2',
  name: 'E2E Super Admin',
  email: 'super.admin@e2e.test',
  role: 'SUPER_ADMIN',
  conversation_id: null,
};

function isoDaysAgo(days: number): string {
  return new Date(Date.UTC(2024, 5, 30, 9, 0, 0) - days * 86_400_000).toISOString();
}

export const NEWS_ITEMS: NewsItemFixture[] = [
  {
    id: 1,
    title: 'New research funding round opens',
    description: 'Applications for the internal research funding round are now open to all eligible staff.',
    published_date: isoDaysAgo(0),
    created_date: isoDaysAgo(0),
  },
  {
    id: 2,
    title: LONG_NEWS_TITLE,
    description: LONG_NEWS_DESCRIPTION,
    published_date: isoDaysAgo(1),
    created_date: isoDaysAgo(1),
  },
  ...Array.from({ length: 10 }, (_, i): NewsItemFixture => ({
    id: i + 3,
    title: `Research office bulletin ${i + 3}`,
    description: `Bulletin ${i + 3} summarises recent updates from the research office.`,
    published_date: isoDaysAgo(i + 2),
    created_date: isoDaysAgo(i + 2),
  })),
];

export const NEWS_SOURCES: NewsSourceFixture[] = [
  {
    id: 1,
    rss_feed: 'https://www.uts.edu.au/news/rss/research',
    created_by: E2E_SUPER_ADMIN.id,
    created_date: isoDaysAgo(30),
    updated_by: E2E_SUPER_ADMIN.id,
    updated_date: isoDaysAgo(30),
  },
  {
    id: 2,
    rss_feed: 'https://example.org/feeds/research-administration-and-grants-long-feed-path.xml',
    created_by: E2E_SUPER_ADMIN.id,
    created_date: isoDaysAgo(20),
    updated_by: E2E_SUPER_ADMIN.id,
    updated_date: isoDaysAgo(10),
  },
];

export const DASHBOARD_TOOLS: ToolFixture[] = [];

export function dashboardFor(user: MockUserFixture): DashboardFixture {
  return { user, news: NEWS_ITEMS.slice(0, 10), tools: DASHBOARD_TOOLS };
}

export function apiError(
  code: ApiErrorBody['error']['code'],
  message: string,
  details?: Record<string, unknown>,
): ApiErrorBody {
  return details ? { error: { code, message, details } } : { error: { code, message } };
}
