import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiGet, apiSend, setTokenProvider, setUnauthorizedHandler } from './client';

vi.mock('../config', () => ({
  config: { apiBaseUrl: '/api', entra: { clientId: 'c', tenantId: 't', apiScope: 's', redirectUri: 'http://localhost' } },
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('api client', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    setTokenProvider(null);
    setUnauthorizedHandler(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('GETs JSON from the base path', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ status: 'ok' }));
    await expect(apiGet('/health')).resolves.toEqual({ status: 'ok' });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/health');
  });

  it('sends JSON bodies', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 1 }, 201));
    await apiSend('POST', '/tools', { name: 'x' });
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.body).toBe(JSON.stringify({ name: 'x' }));
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
  });

  it('parses the error body', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: { code: 'NOT_FOUND', message: 'Missing' } }, 404));
    const err = await apiGet('/news/9').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 404, code: 'NOT_FOUND', message: 'Missing' });
  });

  it('handles non-JSON errors', async () => {
    fetchMock.mockResolvedValue(new Response('oops', { status: 500 }));
    await expect(apiGet('/x')).rejects.toMatchObject({ status: 500, code: 'SERVER_ERROR' });
  });

  it('attaches the bearer token from the provider', async () => {
    setTokenProvider(() => Promise.resolve('tok'));
    fetchMock.mockResolvedValue(jsonResponse({}));
    await apiGet('/me');
    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('Authorization')).toBe('Bearer tok');
  });

  it('does not send when the token provider rejects', async () => {
    setTokenProvider(() => Promise.reject(new Error('no account')));
    await expect(apiGet('/me')).rejects.toThrow('no account');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('invokes the unauthorized handler on 401', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(jsonResponse({ error: { code: 'UNAUTHENTICATED', message: 'Invalid' } }, 401));
    await expect(apiGet('/me')).rejects.toMatchObject({ status: 401, code: 'UNAUTHENTICATED' });
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
