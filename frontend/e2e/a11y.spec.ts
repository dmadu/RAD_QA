import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { mockApi } from './support/mockApi';
import { APP_PAGES, gotoReady } from './support/pages';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('WCAG 2.2 AA axe audit', () => {
  for (const appPage of APP_PAGES) {
    test(`${appPage.name} (${appPage.path}) has no axe violations`, async ({ page }) => {
      await mockApi(page);
      await gotoReady(page, appPage.path);
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
