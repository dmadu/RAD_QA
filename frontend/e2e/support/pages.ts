import { expect, type Page } from '@playwright/test';

export interface AppPage {
  readonly name: string;
  readonly path: string;
  readonly isPublic: boolean;
}

/** Shared page list for the a11y and viewport specs. */
export const APP_PAGES: readonly AppPage[] = [
  { name: 'Home', path: '/', isPublic: true },
  { name: 'Dashboard', path: '/dashboard', isPublic: false },
  { name: 'My Proposals', path: '/proposals', isPublic: false },
  { name: 'Fast Track', path: '/fast-track', isPublic: false },
  { name: 'News list', path: '/news', isPublic: false },
  { name: 'News detail', path: '/news/1', isPublic: false },
  { name: 'Technology Tools', path: '/tools', isPublic: false },
  { name: 'Knowledge Base', path: '/knowledge-base', isPublic: false },
];

export interface Viewport {
  readonly width: number;
  readonly height: number;
}

export const VIEWPORTS: readonly Viewport[] = [
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

/** Navigate and wait until main, its h1 and the network are ready. */
export async function gotoReady(page: Page, path: string): Promise<void> {
  await page.goto(path);
  const main = page.getByRole('main');
  await expect(main).toBeVisible();
  await expect(main.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await page.waitForLoadState('networkidle');
}
