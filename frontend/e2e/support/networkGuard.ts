import type { Page } from '@playwright/test';
import { isLocalHost } from './mockDirectLine';

/**
 * Blocks and records any HTTP or WebSocket request to a non-local host.
 * Must be installed BEFORE the specific mocks: Playwright runs the most
 * recently registered matching route first, so mocks win and this guard
 * only sees requests nobody mocked.
 */
export async function installNetworkGuard(page: Page): Promise<string[]> {
  const blocked: string[] = [];

  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (isLocalHost(url.hostname)) return route.fallback();
    blocked.push(`${route.request().method()} ${url.href}`);
    await route.abort('blockedbyclient');
  });

  await page.routeWebSocket(/.*/, (ws) => {
    const url = new URL(ws.url());
    if (isLocalHost(url.hostname)) {
      ws.connectToServer();
      return;
    }
    blocked.push(`WS ${url.href}`);
    void ws.close({ code: 1008, reason: 'Blocked by e2e network guard' });
  });

  return blocked;
}
