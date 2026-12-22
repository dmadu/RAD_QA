import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./client')>();
  return { ...actual, apiFetch: vi.fn() };
});

import { apiFetch, ApiError } from './client';
import { getNews, listNews, type NewsItem } from './news';

const mockedFetch = vi.mocked(apiFetch);

const item: NewsItem = {
  id: 7,
  title: 'Campus update',
  description: 'Details',
  published_date: '2024-05-01T02:00:00.000Z',
  created_date: '2024-05-01T03:00:00.000Z',
};

function makeApiError(status: number, code: string): ApiError {
  const err = Object.create(ApiError.prototype) as ApiError;
  Object.assign(err, { status, code, message: code, name: 'ApiError' });
  return err;
}

describe('news api', () => {
  beforeEach(() => {
    mockedFetch.mockReset();
  });

  it('listNews calls /api/news and returns the array', async () => {
    mockedFetch.mockResolvedValueOnce([item]);
    await expect(listNews()).resolves.toEqual([item]);
    expect(mockedFetch).toHaveBeenCalledTimes(1);
    expect(mockedFetch.mock.calls[0][0]).toBe('/api/news');
  });

  it('getNews calls /api/news/:id and returns the item', async () => {
    mockedFetch.mockResolvedValueOnce(item);
    await expect(getNews(7)).resolves.toEqual(item);
    expect(mockedFetch.mock.calls[0][0]).toBe('/api/news/7');
  });

  it('getNews accepts a string id', async () => {
    mockedFetch.mockResolvedValueOnce(item);
    await getNews('7');
    expect(mockedFetch.mock.calls[0][0]).toBe('/api/news/7');
  });

  it('getNews propagates a 404 ApiError with status and code', async () => {
    mockedFetch.mockRejectedValueOnce(makeApiError(404, 'NOT_FOUND'));
    const promise = getNews(999);
    await expect(promise).rejects.toBeInstanceOf(ApiError);
    await expect(promise).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });
});
