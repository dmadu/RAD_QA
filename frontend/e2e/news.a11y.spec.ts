import { test, expect, type Page, type Locator } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockNewsApi } from './support/mockNewsApi';
import {
  E2E_RAD_USER,
  E2E_SUPER_ADMIN,
  LONG_NEWS_TITLE,
  NEWS_ITEMS,
} from './fixtures/news-data';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectNoViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    targets: v.nodes.map((n) => n.target.join(' ')),
  }));
  expect(summary, `axe violations in state: ${label}`).toEqual([]);
}

async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
}

function sourceUrlInput(page: Page): Locator {
  return page.getByLabel(/rss|feed|url/i).first();
}

async function focusIsInside(container: Locator): Promise<boolean> {
  return container.evaluate((el) => el.contains(document.activeElement));
}

test.describe('Phase 5 news accessibility', () => {
  test.describe('News list', () => {
    test('populated list (including long text) has no violations', async ({ page }) => {
      await mockNewsApi(page, { user: E2E_RAD_USER });
      await page.goto('/news');
      await settle(page);
      await expect(page.getByRole('link', { name: NEWS_ITEMS[0].title })).toBeVisible();
      await expect(page.getByText(LONG_NEWS_TITLE).first()).toBeVisible();
      await expectNoViolations(page, 'news list populated');
    });

    test('empty state has no violations', async ({ page }) => {
      await mockNewsApi(page, { user: E2E_RAD_USER, news: [] });
      await page.goto('/news');
      await settle(page);
      await expect(page.getByRole('link', { name: NEWS_ITEMS[0].title })).toHaveCount(0);
      await expectNoViolations(page, 'news list empty');
    });

    test('API error state has no violations', async ({ page }) => {
      await mockNewsApi(page, { user: E2E_RAD_USER, news: 'error' });
      await page.goto('/news');
      await settle(page);
      await expect(page.getByRole('link', { name: NEWS_ITEMS[0].title })).toHaveCount(0);
      await expectNoViolations(page, 'news list error');
    });
  });

  test.describe('News detail', () => {
    test('existing item shows title in breadcrumb and has no violations', async ({ page }) => {
      await mockNewsApi(page, { user: E2E_RAD_USER });
      const item = NEWS_ITEMS[1];
      await page.goto(`/news/${item.id}`);
      await settle(page);
      const breadcrumb = page.getByRole('navigation', { name: /breadcrumb/i });
      await expect(breadcrumb).toContainText(item.title);
      await expectNoViolations(page, 'news detail found');
    });

    test('unknown id (404) has no violations', async ({ page }) => {
      await mockNewsApi(page, { user: E2E_RAD_USER });
      await page.goto('/news/99999');
      await settle(page);
      await expectNoViolations(page, 'news detail not found');
    });
  });

  test('dashboard latest news has no violations', async ({ page }) => {
    await mockNewsApi(page, { user: E2E_RAD_USER });
    await page.goto('/dashboard');
    await settle(page);
    await expect(page.getByText(NEWS_ITEMS[0].title).first()).toBeVisible();
    await expectNoViolations(page, 'dashboard news');
  });

  test('keyboard alone reaches a news item and opens its detail page', async ({ page }) => {
    await mockNewsApi(page, { user: E2E_RAD_USER });
    await page.goto('/news');
    await settle(page);
    const target = NEWS_ITEMS[0];
    let reached = false;
    for (let i = 0; i < 60 && !reached; i += 1) {
      await page.keyboard.press('Tab');
      reached = await page.evaluate(
        (href) => {
          const el = document.activeElement;
          return el instanceof HTMLAnchorElement && el.getAttribute('href') === href;
        },
        `/news/${target.id}`,
      );
    }
    expect(reached, 'news item link should be reachable with Tab').toBe(true);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`/news/${target.id}$`));
    await expect(page.getByRole('navigation', { name: /breadcrumb/i })).toContainText(target.title);
  });

  test.describe('SUPER_ADMIN news-source management', () => {
    test('management section and add form default state have no violations', async ({ page }) => {
      await mockNewsApi(page, { user: E2E_SUPER_ADMIN });
      await page.goto('/news');
      await settle(page);
      await expect(sourceUrlInput(page)).toBeVisible();
      await expectNoViolations(page, 'news sources management default');
    });

    test('add form with validation error has no violations', async ({ page }) => {
      await mockNewsApi(page, { user: E2E_SUPER_ADMIN });
      await page.goto('/news');
      await settle(page);
      const input = sourceUrlInput(page);
      await input.fill('not-a-valid-url');
      await input.press('Enter');
      await page.waitForLoadState('networkidle');
      await expect(page.getByText(/valid url/i).first()).toBeVisible();
      await expectNoViolations(page, 'news sources add validation error');
    });

    test('edit form default and validation error states have no violations', async ({ page }) => {
      await mockNewsApi(page, { user: E2E_SUPER_ADMIN });
      await page.goto('/news');
      await settle(page);
      await page.getByRole('button', { name: /edit/i }).first().click();
      await expectNoViolations(page, 'news sources edit default');
      const editInput = page.locator('input[type="url"], input[type="text"]').filter({ hasNot: page.locator('[disabled]') }).last();
      await editInput.fill('also not a url');
      await editInput.press('Enter');
      await page.waitForLoadState('networkidle');
      await expect(page.getByText(/valid url/i).first()).toBeVisible();
      await expectNoViolations(page, 'news sources edit validation error');
    });

    test('delete dialog is accessible and manages focus (Escape)', async ({ page }) => {
      await mockNewsApi(page, { user: E2E_SUPER_ADMIN });
      await page.goto('/news');
      await settle(page);
      const trigger = page.getByRole('button', { name: /delete/i }).first();
      await trigger.focus();
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect.poll(() => focusIsInside(dialog)).toBe(true);
      await expectNoViolations(page, 'news source delete dialog');

      const focusableCount = await dialog
        .locator('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')
        .count();
      for (let i = 0; i < focusableCount + 2; i += 1) {
        await page.keyboard.press('Tab');
        expect(await focusIsInside(dialog), 'Tab must stay inside dialog').toBe(true);
      }
      for (let i = 0; i < focusableCount + 2; i += 1) {
        await page.keyboard.press('Shift+Tab');
        expect(await focusIsInside(dialog), 'Shift+Tab must stay inside dialog').toBe(true);
      }

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test('delete dialog Cancel closes and returns focus to trigger', async ({ page }) => {
      await mockNewsApi(page, { user: E2E_SUPER_ADMIN });
      await page.goto('/news');
      await settle(page);
      const trigger = page.getByRole('button', { name: /delete/i }).first();
      await trigger.focus();
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: /cancel/i }).click();
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  });

  test('RAD_USER does not see news-source management controls', async ({ page }) => {
    await mockNewsApi(page, { user: E2E_RAD_USER });
    await page.goto('/news');
    await settle(page);
    await expect(page.getByLabel(/rss|feed/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /delete|edit|add/i })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: /news sources?/i })).toHaveCount(0);
  });
});
