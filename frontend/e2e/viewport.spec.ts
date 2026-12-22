import { test } from '@playwright/test';
import { mockApi } from './support/mockApi';
import { mockLongText } from './support/mockLongText';
import { APP_PAGES, VIEWPORTS, gotoReady } from './support/pages';
import { expectNoHorizontalOverflow, expectNoLandmarkOverlap } from './support/layout';

for (const viewport of VIEWPORTS) {
  test.describe(`viewport ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const appPage of APP_PAGES) {
      test(`${appPage.name} (${appPage.path}) has no overflow or landmark overlap`, async ({
        page,
      }) => {
        await mockApi(page);
        await mockLongText(page);
        await gotoReady(page, appPage.path);
        await expectNoHorizontalOverflow(page);
        await expectNoLandmarkOverlap(page);
      });
    }
  });
}
