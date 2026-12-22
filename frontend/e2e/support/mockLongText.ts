import type { Page, Route } from '@playwright/test';
import { LONG_NEWS, LONG_TOOL } from '../fixtures/long-text';

async function fulfillGet(route: Route, body: unknown): Promise<void> {
  if (route.request().method() !== 'GET') {
    await route.fallback();
    return;
  }
  await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
}

/**
 * Registers after mockApi so these handlers take precedence for the
 * news list, news detail and tools endpoints.
 */
export async function mockLongText(page: Page): Promise<void> {
  await page.route('**/api/news', (route) => fulfillGet(route, [LONG_NEWS]));
  await page.route(`**/api/news/${LONG_NEWS.id}`, (route) => fulfillGet(route, LONG_NEWS));
  await page.route('**/api/tools', (route) => fulfillGet(route, [LONG_TOOL]));
}
