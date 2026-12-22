import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./client', () => ({
  apiFetch: vi.fn(),
}));

import { apiFetch } from './client';
import {
  createNewsSource,
  listNewsSources,
  removeNewsSource,
  updateNewsSource,
  type NewsSource,
} from './newsSources';

const mockedFetch = vi.mocked(apiFetch);

const SOURCE: NewsSource = {
  id: 7,
  rss_feed: 'https://news.example.com/feed.xml',
  created_by: 'user-1',
  created_date: '2024-05-01T00:00:00.000Z',
  updated_by: 'user-1',
  updated_date: '2024-05-01T00:00:00.000Z',
};

describe('newsSources api', () => {
  afterEach(() => {
    mockedFetch.mockReset();
  });

  it('listNewsSources GETs /api/news-sources and returns the array', async () => {
    mockedFetch.mockResolvedValueOnce([SOURCE]);
    const result = await listNewsSources();
    expect(result).toEqual([SOURCE]);
    expect(mockedFetch).toHaveBeenCalledTimes(1);
    const [path, init] = mockedFetch.mock.calls[0];
    expect(path).toBe('/api/news-sources');
    expect(init?.method).toBe('GET');
    expect(init?.body).toBeUndefined();
  });

  it('createNewsSource POSTs only { rss_feed }', async () => {
    mockedFetch.mockResolvedValueOnce(SOURCE);
    const result = await createNewsSource({ rss_feed: SOURCE.rss_feed });
    expect(result).toEqual(SOURCE);
    const [path, init] = mockedFetch.mock.calls[0];
    expect(path).toBe('/api/news-sources');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ rss_feed: SOURCE.rss_feed });
  });

  it('createNewsSource strips any extra properties from the body', async () => {
    mockedFetch.mockResolvedValueOnce(SOURCE);
    const input = { rss_feed: SOURCE.rss_feed, id: 99, created_by: 'x' };
    await createNewsSource(input);
    const [, init] = mockedFetch.mock.calls[0];
    expect(JSON.parse(String(init?.body))).toEqual({ rss_feed: SOURCE.rss_feed });
  });

  it('updateNewsSource PATCHes /api/news-sources/:id with { rss_feed }', async () => {
    const updated = { ...SOURCE, rss_feed: 'https://news.example.com/other.xml' };
    mockedFetch.mockResolvedValueOnce(updated);
    const result = await updateNewsSource(7, { rss_feed: updated.rss_feed });
    expect(result).toEqual(updated);
    const [path, init] = mockedFetch.mock.calls[0];
    expect(path).toBe('/api/news-sources/7');
    expect(init?.method).toBe('PATCH');
    expect(JSON.parse(String(init?.body))).toEqual({ rss_feed: updated.rss_feed });
  });

  it('removeNewsSource DELETEs /api/news-sources/:id and resolves on 204', async () => {
    mockedFetch.mockResolvedValueOnce(undefined);
    await expect(removeNewsSource(7)).resolves.toBeUndefined();
    const [path, init] = mockedFetch.mock.calls[0];
    expect(path).toBe('/api/news-sources/7');
    expect(init?.method).toBe('DELETE');
    expect(init?.body).toBeUndefined();
  });

  it('surfaces API error code and details', async () => {
    const apiError = Object.assign(new Error('Invalid input'), {
      code: 'VALIDATION_ERROR',
      details: { rss_feed: 'must be a URL' },
    });
    mockedFetch.mockRejectedValueOnce(apiError);
    await expect(createNewsSource({ rss_feed: 'nope' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Invalid input',
      details: { rss_feed: 'must be a URL' },
    });
  });
});
