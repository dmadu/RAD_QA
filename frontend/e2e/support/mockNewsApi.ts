import type { Page, Route } from '@playwright/test';
import {
  NEWS_ITEMS,
  NEWS_SOURCES,
  apiError,
  dashboardFor,
  type MockUserFixture,
  type NewsItemFixture,
  type NewsSourceFixture,
} from '../fixtures/news-data';

export interface NewsMockOptions {
  user: MockUserFixture;
  /** News list to return, or 'error' to return a 500 SERVER_ERROR body. */
  news?: NewsItemFixture[] | 'error';
  sources?: NewsSourceFixture[];
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function json(route: Route, status: number, body: unknown): Promise<void> {
  if (status === 204) return route.fulfill({ status });
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

function isValidUrl(value: unknown): boolean {
  if (typeof value !== 'string' || value.trim() === '') return false;
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function readBody(route: Route): Record<string, unknown> {
  const raw = route.request().postData();
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function invalidUrlError(): unknown {
  return apiError('VALIDATION_ERROR', 'rss_feed must be a valid URL.', {
    rss_feed: 'Must be a valid URL.',
  });
}

/**
 * Installs a network guard plus API mocks for the Phase 5 news features.
 * Playwright evaluates the most recently registered route first, so the guard
 * is registered first and specific mocks afterwards.
 */
export async function mockNewsApi(page: Page, options: NewsMockOptions): Promise<void> {
  const news = options.news ?? NEWS_ITEMS;
  const sources: NewsSourceFixture[] = (options.sources ?? NEWS_SOURCES).map((s) => ({ ...s }));
  let nextId = sources.reduce((m, s) => Math.max(m, s.id), 0) + 1;

  // Network guard: no real calls leave the machine.
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    if (LOCAL_HOSTS.has(url.hostname)) return route.continue();
    return route.abort('blockedbyclient');
  });

  // Any unmocked /api call gets a deterministic 404 instead of hitting a server.
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => json(route, 404, apiError('NOT_FOUND', 'Not found.')),
  );

  await page.route(
    (url) => url.pathname === '/api/me',
    (route) => json(route, 200, options.user),
  );

  await page.route(
    (url) => url.pathname === '/api/dashboard',
    (route) => json(route, 200, dashboardFor(options.user)),
  );

  await page.route(
    (url) => url.pathname === '/api/news',
    (route) =>
      news === 'error'
        ? json(route, 500, apiError('SERVER_ERROR', 'Something went wrong while loading news.'))
        : json(route, 200, news),
  );

  await page.route(
    (url) => /^\/api\/news\/[^/]+$/.test(url.pathname),
    (route) => {
      const id = Number(new URL(route.request().url()).pathname.split('/').pop());
      const item = Array.isArray(news) ? news.find((n) => n.id === id) : undefined;
      return item ? json(route, 200, item) : json(route, 404, apiError('NOT_FOUND', 'News item not found.'));
    },
  );

  await page.route(
    (url) => url.pathname === '/api/news-sources',
    (route) => {
      const method = route.request().method();
      if (method === 'GET') return json(route, 200, sources);
      if (method === 'POST') {
        if (options.user.role !== 'SUPER_ADMIN') {
          return json(route, 403, apiError('FORBIDDEN', 'Super admin role required.'));
        }
        const body = readBody(route);
        if (!isValidUrl(body.rss_feed)) return json(route, 400, invalidUrlError());
        const now = new Date().toISOString();
        const created: NewsSourceFixture = {
          id: nextId++,
          rss_feed: String(body.rss_feed),
          created_by: options.user.id,
          created_date: now,
          updated_by: options.user.id,
          updated_date: now,
        };
        sources.push(created);
        return json(route, 201, created);
      }
      return json(route, 404, apiError('NOT_FOUND', 'Not found.'));
    },
  );

  await page.route(
    (url) => /^\/api\/news-sources\/[^/]+$/.test(url.pathname),
    (route) => {
      const method = route.request().method();
      const id = Number(new URL(route.request().url()).pathname.split('/').pop());
      const index = sources.findIndex((s) => s.id === id);
      if (options.user.role !== 'SUPER_ADMIN' && (method === 'PATCH' || method === 'DELETE')) {
        return json(route, 403, apiError('FORBIDDEN', 'Super admin role required.'));
      }
      if (index === -1) return json(route, 404, apiError('NOT_FOUND', 'News source not found.'));
      if (method === 'PATCH') {
        const body = readBody(route);
        if (!isValidUrl(body.rss_feed)) return json(route, 400, invalidUrlError());
        const updated: NewsSourceFixture = {
          ...sources[index],
          rss_feed: String(body.rss_feed),
          updated_by: options.user.id,
          updated_date: new Date().toISOString(),
        };
        sources[index] = updated;
        return json(route, 200, updated);
      }
      if (method === 'DELETE') {
        sources.splice(index, 1);
        return json(route, 204, null);
      }
      return json(route, 404, apiError('NOT_FOUND', 'Not found.'));
    },
  );
}
