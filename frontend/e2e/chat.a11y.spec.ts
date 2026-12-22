import { expectNoA11yViolations } from './support/axe';
import {
  DASHBOARD_PATH,
  FAST_TRACK_PATH,
  bubbleButton,
  bubbleWindow,
  expect,
  expectVisibleFocus,
  expectWebChatConnected,
  fastTrackPanel,
  startFastTrack,
  tabTo,
  test,
} from './support/chatTest';

const SIGNED_OUT_KEY = 'rad.e2e.signedOut';

test.describe('Chat accessibility (S61, S66, S67)', () => {
  test('pre-login home page renders no chat bubble', async ({ page }) => {
    await page.addInitScript((key) => window.sessionStorage.setItem(key, 'true'), SIGNED_OUT_KEY);
    await page.goto('/');
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.getByRole('button', { name: /copilot|chat/i })).toHaveCount(0);
  });

  test('axe: bubble collapsed', async ({ page }) => {
    await page.goto(DASHBOARD_PATH);
    await expect(bubbleButton(page)).toHaveAttribute('aria-expanded', 'false');
    await expectNoA11yViolations(page, 'bubble collapsed');
  });

  test('axe: bubble expanded with WebChat', async ({ page, chat }) => {
    await page.goto(DASHBOARD_PATH);
    await bubbleButton(page).click();
    await expect(bubbleButton(page)).toHaveAttribute('aria-expanded', 'true');
    await expectWebChatConnected(await bubbleWindow(page), chat);
    await expectNoA11yViolations(page, 'bubble expanded');
  });

  test('axe: Fast Track panel open', async ({ page, chat }) => {
    await page.goto(FAST_TRACK_PATH);
    await startFastTrack(page).click();
    const panel = fastTrackPanel(page);
    await expect(panel).toBeVisible();
    await expectWebChatConnected(panel, chat);
    await expectNoA11yViolations(page, 'Fast Track panel open');
  });

  for (const key of ['Enter', 'Space'] as const) {
    test(`keyboard: bubble opens with ${key}, Escape collapses and returns focus`, async ({ page, chat }) => {
      await page.goto(DASHBOARD_PATH);
      const bubble = bubbleButton(page);
      await tabTo(page, bubble);
      await expect(bubble).toBeFocused();
      await expect(bubble).toHaveAccessibleName(/\S/);
      await expectVisibleFocus(bubble);

      await page.keyboard.press(key);
      await expect(bubble).toHaveAttribute('aria-expanded', 'true');
      await expectWebChatConnected(await bubbleWindow(page), chat);

      await page.keyboard.press('Escape');
      await expect(bubble).toHaveAttribute('aria-expanded', 'false');
      await expect(bubble).toBeFocused();
    });
  }

  for (const key of ['Enter', 'Space'] as const) {
    for (const close of ['Escape', 'close button'] as const) {
      test(`keyboard: Fast Track opens with ${key}, closes with ${close}, focus returns`, async ({ page }) => {
        await page.goto(FAST_TRACK_PATH);
        const start = startFastTrack(page);
        await tabTo(page, start);
        await expectVisibleFocus(start);
        await page.keyboard.press(key);
        const panel = fastTrackPanel(page);
        await expect(panel).toBeVisible();

        if (close === 'Escape') {
          await page.keyboard.press('Escape');
        } else {
          const closeButton = panel.getByRole('button', { name: /close/i }).first();
          await closeButton.focus();
          await page.keyboard.press('Enter');
        }
        await expect(panel).toBeHidden();
        await expect(startFastTrack(page)).toBeFocused();
      });
    }
  }
});
