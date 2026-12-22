import type { Page, Route } from '@playwright/test';
import { dashboardResponse, meUser, newsItems } from '../fixtures/api-data';

function json(route: Route, status: number, body: unknown): Promise<void> {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
}

/**
 * Serve all /api calls from fixtures so E2E tests never reach a real backend.
 * Unknown endpoints return the standard NOT_FOUND error body.
 */
export async function mockApi(page: Page): Promise<void> {
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();

    if (method === 'GET' && path === '/api/me') {
      return json(route, 200, meUser);
    }

    if (method === 'GET' && path === '/api/dashboard') {
      return json(route, 200, dashboardResponse);
    }

    if (method === 'GET' && path === '/api/news') {
      return json(route, 200, newsItems);
    }

    const newsMatch = /^\/api\/news\/(\d+)$/.exec(path);
    if (method === 'GET' && newsMatch) {
      const item = newsItems.find((n) => n.id === Number(newsMatch[1]));
      return item
        ? json(route, 200, item)
        : json(route, 404, { error: { code: 'NOT_FOUND', message: 'News not found' } });
    }

    if (method === 'POST' && (path === '/api/chat/token' || path === '/api/chat/token/refresh')) {
      return json(route, 200, { token: 'fake-directline-token', expires_in: 1800, conversationId: null });
    }

    if (method === 'PUT' && path === '/api/me/conversation') {
      return json(route, 200, meUser);
    }

    return json(route, 404, { error: { code: 'NOT_FOUND', message: `No mock for ${method} ${path}` } });
  });
}
