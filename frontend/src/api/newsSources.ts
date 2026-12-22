import { apiFetch } from './client';

/**
 * A configured RSS news source, as returned by the news-sources API.
 * Field names mirror the backend model attribute names (snake_case).
 */
export interface NewsSource {
  id: number;
  rss_feed: string;
  created_by: string | null;
  created_date: string;
  updated_by: string | null;
  updated_date: string;
}

/** Request body for create and update. Only rss_feed is ever sent. */
export interface NewsSourceInput {
  rss_feed: string;
}

const BASE_PATH = '/api/news-sources';

const JSON_HEADERS: Record<string, string> = { 'Content-Type': 'application/json' };

function itemPath(id: number): string {
  return `${BASE_PATH}/${encodeURIComponent(String(id))}`;
}

function toBody(input: NewsSourceInput): string {
  // Send only rss_feed; audit fields and id are never part of the request body.
  return JSON.stringify({ rss_feed: input.rss_feed });
}

/** GET /api/news-sources - SUPER_ADMIN only. */
export function listNewsSources(): Promise<NewsSource[]> {
  return apiFetch<NewsSource[]>(BASE_PATH, { method: 'GET' });
}

/** POST /api/news-sources - resolves with the created source (201). */
export function createNewsSource(input: NewsSourceInput): Promise<NewsSource> {
  return apiFetch<NewsSource>(BASE_PATH, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: toBody(input),
  });
}

/** PATCH /api/news-sources/:id - resolves with the updated source (200). */
export function updateNewsSource(id: number, input: NewsSourceInput): Promise<NewsSource> {
  return apiFetch<NewsSource>(itemPath(id), {
    method: 'PATCH',
    headers: JSON_HEADERS,
    body: toBody(input),
  });
}

/** DELETE /api/news-sources/:id - resolves with no value on 204. */
export async function removeNewsSource(id: number): Promise<void> {
  await apiFetch<void>(itemPath(id), { method: 'DELETE' });
}
