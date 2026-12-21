import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiClient, createApiClient, joinUrl } from './client';

type FetchMock = ReturnType<typeof vi.fn<(input: string, init: RequestInit) => Promise<Response>>>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function lastCall(fetchMock: FetchMock): { url: string; init: RequestInit } {
  const call = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
  if (!call) {
    throw new Error('fetch was not called');
  }
  return { url: call[0], init: call[1] };
}

function headersOf(init: RequestInit): Record<string, string> {
  return (init.headers ?? {}) as Record<string, string>;
}

describe('api client', () => {
  let fetchMock: FetchMock;

  beforeEach(() => {
    fetchMock = vi.fn<(input: string, init: RequestInit) => Promise<Response>>();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('URL building', () => {
    it('joins base and path with exactly one slash', () => {
      expect(joinUrl('/api', 'health')).toBe('/api/health');
      expect(joinUrl('/api/', '/health')).toBe('/api/health');
      expect(joinUrl('/api//', '//health')).toBe('/api/health');
      expect(joinUrl('/api', '/news/1')).toBe('/api/news/1');
      expect(joinUrl('https://example.org/api/', 'tools')).toBe('https://example.org/api/tools');
      expect(joinUrl('', 'health')).toBe('/health');
    });

    it('requests the URL built from the configured base', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ status: 'ok' }));
      const client = createApiClient({ baseUrl: '/api/' });

      await client.get('/health');

      expect(lastCall(fetchMock).url).toBe('/api/health');
    });

    it('default client uses the default /api base', async () => {
      fetchMock.mockResolvedValue(jsonResponse({ status: 'ok' }));

      await apiClient.get('health');

