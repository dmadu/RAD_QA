/**
 * News ingestion logic (plain module, testable without the Sails helper wrapper).
 *
 * Loads every NewsSource, fetches/parses each RSS feed through an injectable
 * parser (default: rss-parser), maps items to News rows and inserts new ones,
 * de-duplicating on the exact (title, published_date) pair. Failures are
 * isolated per feed; a single info summary is logged at the end of the run.
 */
import Parser from 'rss-parser';

/** Subset of an rss-parser item that the ingestion uses. */
export interface FeedItem {
  title?: string;
  contentSnippet?: string;
  content?: string;
  description?: unknown;
  isoDate?: string;
  pubDate?: string;
}

/** Parser abstraction so tests can inject a mock. */
export interface FeedParser {
  parseURL(url: string): Promise<{ items?: FeedItem[] }>;
}

export interface IngestSummary {
  feedsProcessed: number;
  itemsInserted: number;
  failures: number;
}

export interface MappedNewsItem {
  title: string;
  description: string;
  published_date: Date;
}

export interface IngestOptions {
  parser?: FeedParser;
  now?: () => Date;
}

interface NewsSourceRecord {
  id: number;
  rss_feed: string;
}

interface NewsRecord {
  id: number;
  title: string;
}

interface NewsSourceModelLike {
  find(criteria?: Record<string, unknown>): PromiseLike<NewsSourceRecord[]>;
}

interface NewsModelLike {
  find(criteria: Record<string, unknown>): PromiseLike<NewsRecord[]>;
  create(values: Record<string, unknown>): PromiseLike<unknown>;
}

interface LoggerLike {
  info(...args: unknown[]): void;
  warn(...args: unknown[]): void;
}

interface SailsLike {
  log: LoggerLike;
  models: Record<string, unknown>;
}

const DEFAULT_FEED_TIMEOUT_MS = 15000;

function getSails(): SailsLike {
  const s = (globalThis as { sails?: SailsLike }).sails;
  if (!s) {
    throw new Error('Sails is not available; news ingestion requires a lifted Sails app.');
  }
  return s;
}

function getModel<T>(s: SailsLike, identity: string): T {
  const model = s.models[identity];
  if (!model) {
    throw new Error(`Model "${identity}" is not registered.`);
  }
  return model as T;
}

/** Default parser backed by an rss-parser instance. */
export function createDefaultParser(): FeedParser {
  const parser = new Parser({ timeout: DEFAULT_FEED_TIMEOUT_MS });
  return {
    parseURL: async (url: string): Promise<{ items?: FeedItem[] }> => {
      const output = await parser.parseURL(url);
      return { items: output.items as FeedItem[] };
    },
  };
}

function nonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseDate(value: unknown): Date | null {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Map a feed item to a News row (without created_date).
 * Returns null when the item has no usable title.
 */
export function mapFeedItem(item: FeedItem, now: Date): MappedNewsItem | null {
  const title = nonEmptyString(item.title);
  if (!title) {
    return null;
  }

  const description =
    nonEmptyString(item.contentSnippet) ??
    nonEmptyString(item.content) ??
    nonEmptyString(item.description) ??
    '';

  const published_date = parseDate(item.isoDate) ?? parseDate(item.pubDate) ?? new Date(now.getTime());

  return { title, description, published_date };
}

function dedupeKey(title: string, publishedDate: Date): string {
  return `${title}\u0000${publishedDate.toISOString()}`;
}

function errorMessage(err: unknown): string {
  if (err instanceof Error) {
    return err.message;
  }
  return String(err);
}

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    (err as { code?: unknown }).code === 'E_UNIQUE'
  );
}

/**
 * Run one ingestion pass across every configured NewsSource.
 * Errors outside per-feed processing (e.g. loading sources) propagate.
 */
export async function ingestNews(options: IngestOptions = {}): Promise<IngestSummary> {
  const s = getSails();
  const parser = options.parser ?? createDefaultParser();
  const now = options.now ?? ((): Date => new Date());

  const NewsSource = getModel<NewsSourceModelLike>(s, 'newssource');
  const News = getModel<NewsModelLike>(s, 'news');

  const sources = await NewsSource.find({});

  const summary: IngestSummary = { feedsProcessed: 0, itemsInserted: 0, failures: 0 };
  const seen = new Set<string>();

  for (const source of sources) {
    const url = source.rss_feed;
    summary.feedsProcessed += 1;
    try {
      const feed = await parser.parseURL(url);
      const items = Array.isArray(feed.items) ? feed.items : [];

      for (const item of items) {
        const mapped = mapFeedItem(item, now());
        if (!mapped) {
          continue;
        }

        const key = dedupeKey(mapped.title, mapped.published_date);
        if (seen.has(key)) {
          continue;
        }
        seen.add(key);

        const existing = await News.find({
          where: { title: mapped.title, published_date: mapped.published_date },
          limit: 1,
        });
        if (existing.length > 0) {
          continue;
        }

        try {
          await News.create({
            title: mapped.title,
            description: mapped.description,
            published_date: mapped.published_date,
            created_date: now(),
          });
          summary.itemsInserted += 1;
        } catch (err: unknown) {
          if (isUniqueViolation(err)) {
            continue;
          }
          throw err;
        }
      }
    } catch (err: unknown) {
      summary.failures += 1;
      s.log.warn(`News ingestion: feed failed (${url}): ${errorMessage(err)}`);
    }
  }

  s.log.info(
    `News ingestion complete: feedsProcessed=${summary.feedsProcessed}, ` +
      `itemsInserted=${summary.itemsInserted}, failures=${summary.failures}`,
    summary,
  );

  return summary;
}
