/**
 * Narrow typings for the NewsSource Waterline model as used by the
 * news-sources actions.
 */

export interface NewsSourceRecord {
  id: number;
  rss_feed: string;
  created_by: string;
  created_date: Date | string;
  updated_by: string;
  updated_date: Date | string;
}

export interface WaterlineQuery<T> extends PromiseLike<T> {
  fetch(): WaterlineQuery<T>;
  intercept(code: string, handler: (err: Error) => unknown): WaterlineQuery<T>;
}

export interface NewsSourceModel {
  find(criteria?: Record<string, unknown>): { sort(order: string): PromiseLike<NewsSourceRecord[]> };
  create(values: Record<string, unknown>): WaterlineQuery<NewsSourceRecord>;
  updateOne(criteria: { id: number }): {
    set(values: Record<string, unknown>): WaterlineQuery<NewsSourceRecord | undefined>;
  };
  destroyOne(criteria: { id: number }): WaterlineQuery<NewsSourceRecord | undefined>;
}

interface SailsWithModels {
  models: Record<string, unknown>;
}

export function getNewsSourceModel(): NewsSourceModel {
  const runtime = (globalThis as unknown as { sails: SailsWithModels }).sails;
  return runtime.models.newssource as NewsSourceModel;
}

export const DUPLICATE_RSS_FEED_MESSAGE = 'A news source with this rss_feed already exists.';
export const NEWS_SOURCE_NOT_FOUND_MESSAGE = 'News source not found.';
