import { expect, type ElementHandle, type Page } from '@playwright/test';

export const LANDMARK_ROLES = ['banner', 'navigation', 'main', 'contentinfo'] as const;
export type LandmarkRole = (typeof LANDMARK_ROLES)[number];

const TOLERANCE_PX = 1;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Landmark {
  label: string;
  box: Box;
  handle: ElementHandle<SVGElement | HTMLElement>;
}

async function clientWidth(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.clientWidth);
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const m = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    m.scrollWidth,
    `Horizontal overflow: scrollWidth ${m.scrollWidth}px > clientWidth ${m.clientWidth}px (by ${m.scrollWidth - m.clientWidth}px)`,
  ).toBeLessThanOrEqual(m.clientWidth);
}

async function collectLandmarks(
  page: Page,
  roles: readonly LandmarkRole[],
): Promise<Landmark[]> {
  const found: Landmark[] = [];
  for (const role of roles) {
    const locators = await page.getByRole(role).all();
    for (const [index, locator] of locators.entries()) {
      if (!(await locator.isVisible())) continue;
      const box = await locator.boundingBox();
      if (!box || box.width === 0 || box.height === 0) continue;
      const name = await locator.getAttribute('aria-label');
      const label = `${role}${name ? ` "${name}"` : ''} #${index}`;
      found.push({ label, box, handle: await locator.elementHandle() });
    }
  }
  return found;
}

function overlap(a: Box, b: Box): { x: number; y: number } {
  return {
    x: Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x),
    y: Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y),
  };
}

/**
 * Asserts no visible pair of key landmarks intersects (1px tolerance) and each
 * landmark's right edge is within clientWidth. Nested landmarks are skipped.
 */
export async function expectNoLandmarkOverlap(
  page: Page,
  roles: readonly LandmarkRole[] = LANDMARK_ROLES,
): Promise<void> {
  const landmarks = await collectLandmarks(page, roles);
  const width = await clientWidth(page);
  const failures: string[] = [];

  for (const lm of landmarks) {
    const right = lm.box.x + lm.box.width;
    if (right > width + TOLERANCE_PX) {
      failures.push(`${lm.label} right edge ${right.toFixed(1)}px exceeds clientWidth ${width}px`);
    }
  }

  for (let i = 0; i < landmarks.length; i += 1) {
    for (let j = i + 1; j < landmarks.length; j += 1) {
      const a = landmarks[i];
      const b = landmarks[j];
      const nested = await a.handle.evaluate(
        (el, other) => el.contains(other) || other.contains(el),
        b.handle,
      );
      if (nested) continue;
      const o = overlap(a.box, b.box);
      if (o.x > TOLERANCE_PX && o.y > TOLERANCE_PX) {
        failures.push(
          `${a.label} overlaps ${b.label} by ${o.x.toFixed(1)}px x ${o.y.toFixed(1)}px`,
        );
      }
    }
  }

  expect(failures, failures.join('\n')).toEqual([]);
}
