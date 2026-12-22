import { useEffect, useRef, type RefObject } from 'react';

export const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.getAttribute('aria-hidden') !== 'true',
  );
}

export interface UseFocusTrapOptions {
  initialFocusRef?: RefObject<HTMLElement>;
  onEscape?: () => void;
}

/**
 * Traps Tab / Shift+Tab inside the container while active, moves focus in on
 * activation, calls onEscape on Escape and restores focus on deactivation.
 */
export function useFoc