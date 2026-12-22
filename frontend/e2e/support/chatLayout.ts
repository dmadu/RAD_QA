import { expect, type Locator, type Page } from '@playwright/test';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NamedBox {
  name: string;
  box: Box;
}

/** Viewports required by S63, matching viewport.spec.ts. */
export const CHAT_VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
] as const;

/** True when two boxes share an area larger than a 1px rounding tolerance. */
export function intersects(a: Box, b: Box, tolerance = 1): boolean {
  const w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return w > tolerance && h > tolerance;
}

export async function expectNoHorizontalScroll(page: Page, label: string): Promise<void> {
  const m = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(m.scrollWidth, `horizontal scroll: ${label}`).toBeLessThanOrEqual(m.clientWidth);
}

async function visibleBoxes(locator: Locator, prefix: string): Promise<NamedBox[]> {
  const out: NamedBox[] = [];
  for (const item of await locator.all()) {
    if (!(await item.isVisible())) continue;
    const box = await item.boundingBox();
    if (!box || box.width === 0 || box.height === 0) continue;
    const name = (await item.textContent())?.trim() || (await item.getAttribute('aria-label')) || '?';
    out.push({ name: `${prefix} "${name}"`, box });
  }
  return out;
}

/** Header/nav links, banner buttons (sign-out/user) and page primary actions. */
export async function primaryControls(page: Page, exclude: Locator[] = []): Promise<NamedBox[]> {
  const excluded: Box[] = [];
  for (const e of exclude) {
    const b = (await e.isVisible()) ? await e.boundingBox() : null;
    if (b) excluded.push(b);
  }
  const banner = page.getByRole('banner');
  const all = [
    ...(await visibleBoxes(banner.getByRole('link'), 'header link')),
    ...(await visibleBoxes(banner.getByRole('button'), 'header button')),
    ...(await visibleBoxes(page.getByRole('navigation').getByRole('link'), 'nav link')),
    ...(await visibleBoxes(page.getByRole('button', { name: 'Start fast track' }), 'primary action')),
  ];
  return all.filter((c) => !excluded.some((x) => x.x === c.box.x && x.y === c.box.y));
}

export async function expectNoOverlap(page: Page, surface: Locator, label: string, exclude: Locator[] = []): Promise<void> {
  const box = await surface.boundingBox();
  expect(box, `${label} has a bounding box`).not.toBeNull();
  if (!box) return;
  const controls = await primaryControls(page, [surface, ...exclude]);
  expect(controls.length, `${label}: primary controls found`).toBeGreaterThan(0);
  const hits = controls.filter((c) => intersects(box, c.box)).map((c) => c.name);
  expect(hits, `${label} overlaps primary controls`).toEqual([]);
}
