import { apiFetch } from './client';

/**
 * A news item ingested from an RSS feed.
 * Field names mirror the backend model attributes (snake_case).
 */
export interface NewsItem {
  id: number;
  title: string;
  description: string;
  /** ISO 8601 timestamp */
  published_date: string;
  /** ISO 8601 timestamp */
  created_date: string;
}

/**
 * GET /api/news - bare array ordered by published_date DESC.
 */
export function listNews(): Promise<NewsItem[]> {
  return apiFetch<NewsItem[]>('/api/news');
}

/**
 * GET /api/news/:id - rejects with the client's ApiError (status 404, code NOT_FOUND)
 * when the item does not exist.
 */
export function getNews(id: number | string): Promise<NewsItem> {
  return apiFetch<NewsItem>(`/api/news/${encodeURIComponent(String(id))}`);
}
