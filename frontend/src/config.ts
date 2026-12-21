/**
 * The single module that reads import.meta.env.VITE_* values.
 * Every other module must import `config` from here.
 * No secrets belong here: all values are embedded in the browser bundle.
 */

export interface AppConfig {
  /** Base URL for backend API calls, e.g. '/api'. */
  readonly apiBaseUrl: string;
}

export const DEFAULT_API_BASE_URL = '/api';

function readString(value: string | undefined, fallback: string): string {
  if (typeof value !== 'string') {
    return fallback;
  }
  const trimmed = value.trim();
  return trimmed === '' ? fallback : trimmed;
}

export const config: AppConfig = Object.freeze({
  apiBaseUrl: readString(import.meta.env.VITE_API_BASE_URL, DEFAULT_API_BASE_URL),
});
