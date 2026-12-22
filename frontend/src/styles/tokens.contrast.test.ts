import { describe, expect, it } from 'vitest';

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT_PAIRS: Array<[string, string, string]> = [
  ['text on surface', '#1a1a1a', '#ffffff'],
  ['text on bg', '#1a1a1a', '#f5f5f5'],
  ['muted on surface', '#595959', '#ffffff'],
  ['muted on bg', '#595959', '#f5f5f5'],
  ['link on surface', '#1d4ed8', '#ffffff'],
  ['link on bg', '#1d4ed8', '#f5f5f5'],
  ['link hover on surface', '#1e40af', '#ffffff'],
  ['on-primary', '#ffffff', '#1d4ed8'],
  ['on-primary hover', '#ffffff', '#1e40af'],
  ['on-danger', '#ffffff', '#b91c1c'],
  ['on-danger hover', '#ffffff', '#991b1b'],
  ['error on surface', '#b91c1c', '#ffffff'],
  ['error on error-bg', '#b91c1c', '#fef2f2'],
  ['text on error-bg', '#1a1a1a', '#fef2f2'],
];

const UI_PAIRS: Array<[string, string, string]> = [
  ['border-strong on surface', '#767676', '#ffffff'],
  ['border-strong on bg', '#767676', '#f5f5f5'],
  ['primary boundary', '#1d4ed8', '#ffffff'],
  ['danger boundary', '#b91c1c', '#ffffff'],
  ['focus on surface', '#1d4ed8', '#ffffff'],
  ['focus on bg', '#1d4ed8', '#f5f5f5'],
  ['focus on error-bg', '#1d4ed8', '#fef2f2'],
];

describe('tokens.css contrast', () => {
  it.each(TEXT_PAIRS)('%s meets 4.5:1', (_name, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(UI_PAIRS)('%s meets 3:1', (_name, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(3);
  });
});
