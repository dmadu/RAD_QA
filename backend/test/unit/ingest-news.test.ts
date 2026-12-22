import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import Parser from 'rss-parser';
import {
  ingestNews,
  mapFeedItem,
  type FeedItem,
  type FeedParser,
} from '../../api/lib/news-ingestion';

interface NewsRow {
  id: number;
  title: string;
  description: string;
  published_date: Date | string;
  created_date: Date | string;
}

interface ModelLike<T> {
  find(criteria?: Record<string, unknown>): PromiseLike<T[]>;
  create(values: Record<string, unknown>): PromiseLike<unknown>;
  destroy(criteria: Record<string, unknown>): PromiseLike<unknown>;
}

type LogFn = (...args: unknown[]) => void;

interface SailsTestLike {
  log: { info: LogFn; warn: LogFn };
  models: Record<string, unknown>;
  helpers: Record<string, unknown>;
}

function getSails(): SailsTestLike {
  const s = (globalThis as { sails?: SailsTestLike }).sails;
  if (!s) {
    throw new Error('Sails must be lifted for these tests');
  }
  return s;
}

function model<T>(identity: string): ModelLike<T> {
  return getSails().models[identity] as ModelLike<T>;
}

function fixturePath(name: string): string {
  const candidates = [
    path.resolve(__dirname, '..', 'fixtures', 'rss', name),
    path.resolve(process.cwd(), 'test', 'fixtures', 'rss', name),
    path.resolve(process.cwd(), 'backend', 'test', 'fixtures', 'rss', name),
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    throw new Error(`Fixture not found: ${name}`);
  }
  return found;
}

function readFixture(name: string): string {
  return fs.readFileSync(fixturePath(name), 'utf8');
}

const realParser = new Parser();

async function parseFixture(name: string): Promise<{ items: FeedItem[] }> {
  const out = await realParser.parseString(readFixture(name));
  return { items: out.items as FeedItem[] };
}

function mockParser(handlers: Record<string, () => Promise<{ items: FeedItem[] }>>): FeedParser {
  return {
    parseURL: (url: string): Promise<{ items: FeedItem[] }> => {
      const handler = handlers[url];
      if (!handler) {
        return Promise.reject(new Error(`No mock for ${url}`));
      }
      return handler();
    },
  };
}

const TEST_USER_ID = 'ingest-news-test-user';
const FEED_A = 'https://feeds.example.com/a.xml';
const FEED_B = 'https://feeds.example.com/b.xml';
const FEED_UNREACHABLE = 'https://unreachable.example.com/feed.xml';
const FEED_MALFORMED = 'https://feeds.example.com/malformed.xml';

async function seedSources(urls: string[]): Promise<void> {
  const now = new Date();
  for (const url of urls) {
    await model<unknown>('newssource').create({
      rss_feed: url,
      created_by: TEST_USER_ID,
      created_date: now,
      updated_by: TEST_USER_ID,
      updated_date: now,
    });
  }
}

async function allNews(): Promise<NewsRow[]> {
  const rows = await model<NewsRow>('news').find({ sort: 'title ASC' });
  return rows;
}

interface LogCapture {
  info: unknown[][];
  warn: unknown[][];
  restore: () => void;
}

function stubLogger(): LogCapture {
  const log = getSails().log;
  const originalInfo = log.info;
  const originalWarn = log.warn;
  const capture: LogCapture = {
    info: [],
    warn: [],
    restore: (): void => {
      log.info = originalInfo;
      log.warn = originalWarn;
    },
  };
  log.info = (...args: unknown[]): void => {
    capture.info.push(args);
  };
  log.warn = (...args: unknown[]): void => {
    capture.warn.push(args);
  };
  return capture;
}

describe('news ingestion', () => {
  describe('mapFeedItem (parsing with real rss-parser)', () => {
    it('maps title, description and published_date from fixture XML', async () => {
      const now = new Date('2030-06-01T00:00:00.000Z');
      const feed = await parseFixture('valid-feed.xml');
      const mapped = feed.items.map((item) => mapFeedItem(item, now));

      assert.strictEqual(mapped.length, 4);

      const first = mapped[0];
      assert.ok(first);
      assert.strictEqual(first.title, 'First item');
      assert.strictEqual(first.description, 'First description');
      assert.strictEqual(first.published_date.toISOString(), '2024-01-01T10:00:00.000Z');

      const second = mapped[1];
      assert.ok(second);
      assert.strictEqual(second.title, 'Second item');
      assert.strictEqual(second.description, '');
      assert.strictEqual(second.published_date.toISOString(), '2024-01-02T11:30:00.000Z');

      assert.strictEqual(mapped[2], null, 'item without title is skipped');

      const noDate = mapped[3];
      assert.ok(noDate);
      assert.strictEqual(noDate.title, 'No date item');
      assert.strictEqual(noDate.description, 'Plain text body');
      assert.strictEqual(noDate.published_date.getTime(), now.getTime());
    });

    it('falls back to content, then description text, for description', () => {
      const now = new Date();
      const withContent = mapFeedItem({ title: 'A', content: '<p>Body</p>' }, now);
      assert.ok(withContent);
      assert.strictEqual(withContent.description, '<p>Body</p>');

      const withDescription = mapFeedItem({ title: 'B', description: 'Desc text' }, now);
      assert.ok(withDescription);
      assert.strictEqual(withDescription.description, 'Desc text');

      const empty = mapFeedItem({ title: 'C' }, now);
      assert.ok(empty);
      assert.strictEqual(empty.description, '');
    });

    it('uses isoDate, then pubDate, then now', () => {
      const now = new Date('2031-01-01T00:00:00.000Z');
      const iso = mapFeedItem(
        { title: 'X', isoDate: '2024-03-01T00:00:00.000Z', pubDate: 'Fri, 01 Mar 2019 00:00:00 GMT' },
        now,
      );
      assert.ok(iso);
      assert.strictEqual(iso.published_date.toISOString(), '2024-03-01T00:00:00.000Z');

      const pub = mapFeedItem({ title: 'Y', isoDate: 'not-a-date', pubDate: 'Wed, 03 Jan 2024 00:00:00 GMT' }, now);
      assert.ok(pub);
      assert.strictEqual(pub.published_date.toISOString(), '2024-01-03T00:00:00.000Z');

      const fallback = mapFeedItem({ title: 'Z', pubDate: 'garbage' }, now);
      assert.ok(fallback);
      assert.strictEqual(fallback.published_date.getTime(), now.getTime());
    });

    it('skips items with whitespace-only titles', () => {
      assert.strictEqual(mapFeedItem({ title: '   ' }, new Date()), null);
      assert.strictEqual(mapFeedItem({}, new Date()), null);
    });
  });

  describe('ingestNews (storage, de-duplication, failure isolation)', () => {
    let logs: LogCapture | null = null;

    before(async () => {
      const existing = await model<{ id: string }>('user').find({ id: TEST_USER_ID });
      if (existing.length === 0) {
        await model<unknown>('user').create({
          id: TEST_USER_ID,
          name: 'Ingest Test',
          email: 'ingest.test@example.com',
          role: 'RAD_USER',
        });
      }
    });

    beforeEach(async () => {
      await model<unknown>('news').destroy({});
      await model<unknown>('newssource').destroy({});
      logs = stubLogger();
    });

    afterEach(async () => {
      if (logs) {
        logs.restore();
        logs = null;
      }
      await model<unknown>('news').destroy({});
      await model<unknown>('newssource').destroy({});
    });

    after(async () => {
      await model<unknown>('user').destroy({ id: TEST_USER_ID });
    });

    it('returns zeros and logs a summary when there are no sources', async () => {
      const summary = await ingestNews({ parser: mockParser({}) });
      assert.deepStrictEqual(summary, { feedsProcessed: 0, itemsInserted: 0, failures: 0 });
      assert.ok(logs);
      assert.strictEqual(logs.info.length, 1);
      assert.strictEqual(logs.warn.length, 0);
    });

    it('is exposed as sails.helpers.ingestNews', () => {
      assert.strictEqual(typeof getSails().helpers.ingestNews, 'function');
    });

    it('stores mapped items with created_date close to now', async () => {
      await seedSources([FEED_A, FEED_B]);
      const before = Date.now();
      const summary = await ingestNews({
        parser: mockParser({
          [FEED_A]: () => parseFixture('valid-feed.xml'),
          [FEED_B]: () =>
            Promise.resolve({
              items: [{ title: 'Feed B item', content: 'B body', isoDate: '2024-02-01T00:00:00.000Z' }],
            }),
        }),
      });
      const after = Date.now();

      assert.deepStrictEqual(summary, { feedsProcessed: 2, itemsInserted: 4, failures: 0 });

      const rows = await allNews();
      assert.deepStrictEqual(
        rows.map((r) => r.title),
        ['Feed B item', 'First item', 'No date item', 'Second item'],
      );

      const byTitle = new Map(rows.map((r) => [r.title, r]));
      const first = byTitle.get('First item');
      assert.ok(first);
      assert.strictEqual(first.description, 'First description');
      assert.strictEqual(new Date(first.published_date).toISOString(), '2024-01-01T10:00:00.000Z');

      const second = byTitle.get('Second item');
      assert.ok(second);
      assert.strictEqual(second.description, '');

      const b = byTitle.get('Feed B item');
      assert.ok(b);
      assert.strictEqual(b.description, 'B body');
      assert.strictEqual(new Date(b.published_date).toISOString(), '2024-02-01T00:00:00.000Z');

      for (const row of rows) {
        const created = new Date(row.created_date).getTime();
        assert.ok(created >= before - 1000 && created <= after + 1000, `created_date near now for ${row.title}`);
      }

      assert.ok(logs);
      assert.strictEqual(logs.info.length, 1);
      assert.deepStrictEqual(logs.info[0]?.[1], summary);
    });

    it('never inserts duplicate (title, published_date) pairs', async () => {
      await seedSources([FEED_A, FEED_B]);
      const dupItem: FeedItem = { title: 'Dup', contentSnippet: 'd', isoDate: '2024-05-05T05:05:05.000Z' };
      const parser = mockParser({
        [FEED_A]: () =>
          Promise.resolve({
            items: [dupItem, { ...dupItem }, { title: 'Dup', isoDate: '2024-05-06T00:00:00.000Z' }],
          }),
        [FEED_B]: () => Promise.resolve({ items: [{ ...dupItem }] }),
      });

      const first = await ingestNews({ parser });
      assert.deepStrictEqual(first, { feedsProcessed: 2, itemsInserted: 2, failures: 0 });

      const second = await ingestNews({ parser });
      assert.deepStrictEqual(second, { feedsProcessed: 2, itemsInserted: 0, failures: 0 });

      const rows = await allNews();
      assert.strictEqual(rows.length, 2);
      const keys = rows.map((r) => `${r.title}|${new Date(r.published_date).toISOString()}`);
      assert.strictEqual(new Set(keys).size, keys.length);
    });

    it('isolates unreachable and malformed feeds', async () => {
      await seedSources([FEED_UNREACHABLE, FEED_A, FEED_MALFORMED, FEED_B]);
      const summary = await ingestNews({
        parser: mockParser({
          [FEED_UNREACHABLE]: () => Promise.reject(new Error('getaddrinfo ENOTFOUND unreachable.example.com')),
          [FEED_A]: () => parseFixture('valid-feed.xml'),
          [FEED_MALFORMED]: () => parseFixture('malformed-feed.xml'),
          [FEED_B]: () =>
            Promise.resolve({ items: [{ title: 'Still stored', isoDate: '2024-04-04T00:00:00.000Z' }] }),
        }),
      });

      assert.deepStrictEqual(summary, { feedsProcessed: 4, itemsInserted: 4, failures: 2 });

      const titles = (await allNews()).map((r) => r.title);
      assert.deepStrictEqual(titles, ['First item', 'No date item', 'Second item', 'Still stored']);

      assert.ok(logs);
      assert.strictEqual(logs.warn.length, 2);
      const warnText = logs.warn.map((args) => String(args[0]));
      assert.ok(warnText.some((t) => t.includes(FEED_UNREACHABLE) && t.includes('ENOTFOUND')));
      assert.ok(warnText.some((t) => t.includes(FEED_MALFORMED)));

      assert.strictEqual(logs.info.length, 1);
      assert.deepStrictEqual(logs.info[0]?.[1], summary);
    });
  });
});
