import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { mockApi } from './mockApi';
import { mockChatApi, type ChatApiCalls } from './mockChat';
import { mockDirectLine, type DirectLineCalls } from './mockDirectLine';
import { installNetworkGuard } from './networkGuard';
import { BOT_GREETING } from '../fixtures/chat-data';

export interface ChatHarness {
  api: ChatApiCalls;
  directLine: DirectLineCalls;
  blocked: string[];
}

/** Auto fixture: network guard, API mocks, chat mocks and Direct Line stub on every chat test. */
export const test = base.extend<{ chat: ChatHarness }>({
  chat: [
    async ({ page }, use) => {
      const blocked = await installNetworkGuard(page);
      await mockApi(page);
      const api = await mockChatApi(page);
      const directLine = await mockDirectLine(page);
      await use({ api, directLine, blocked });
      expect(blocked, 'unmocked external requests').toEqual([]);
      expect(directLine.unknown, 'unstubbed Direct Line paths').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const DASHBOARD_PATH = '/dashboard';
export const FAST_TRACK_PATH = '/fast-track';

export function bubbleButton(page: Page): Locator {
  return page.getByRole('button', { name: /copilot|chat/i }).and(page.locator('[aria-expanded]')).first();
}

/** The expanded bubble window: the element referenced by aria-controls, else a named dialog/region. */
export async function bubbleWindow(page: Page): Promise<Locator> {
  const id = await bubbleButton(page).getAttribute('aria-controls');
  if (id) return page.locator(`[id="${id}"]`);
  return page.getByRole('dialog', { name: /copilot|chat/i }).or(page.getByRole('region', { name: /copilot|chat/i })).first();
}

export function startFastTrack(page: Page): Locator {
  return page.getByRole('button', { name: 'Start fast track' });
}

export function fastTrackPanel(page: Page): Locator {
  return page
    .getByRole('region', { name: /fast track|chat/i })
    .or(page.getByRole('dialog', { name: /fast track|chat/i }))
    .or(page.getByRole('complementary', { name: /fast track|chat/i }))
    .first();
}

/** Proves WebChat is connected through the stubbed token + Direct Line. */
export async function expectWebChatConnected(scope: Locator, chat: ChatHarness): Promise<void> {
  await expect(scope.getByText(BOT_GREETING)).toBeVisible();
  await expect(scope.getByRole('textbox').first()).toBeVisible();
  expect(chat.api.token + chat.api.refresh, 'chat token endpoint used').toBeGreaterThan(0);
  expect(chat.directLine.conversationsStarted + chat.directLine.conversationsResumed + chat.directLine.socketsOpened).toBeGreaterThan(0);
}

/** Moves focus to target using only the Tab key. */
export async function tabTo(page: Page, target: Locator, maxTabs = 80): Promise<void> {
  for (let i = 0; i < maxTabs; i += 1) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error('Target not reachable by Tab');
}

/** Visible focus indicator: a non-zero outline or a box-shadow ring while focused. */
export async function expectVisibleFocus(target: Locator): Promise<void> {
  const style = await target.evaluate((el) => {
    const s = getComputedStyle(el);
    return { outlineStyle: s.outlineStyle, outlineWidth: parseFloat(s.outlineWidth), boxShadow: s.boxShadow };
  });
  const outline = style.outlineStyle !== 'none' && style.outlineWidth > 0;
  const shadow = style.boxShadow !== 'none' && style.boxShadow !== '';
  expect(outline || shadow, 'visible focus indicator').toBe(true);
}
