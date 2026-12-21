import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMe } from './me';
import { setTokenProvider } from './client';

vi.mock('../config', () => ({
  config: { apiBaseUrl: '/api', entra: { clientId: 'c', tenantId: 't', apiScope: 's', redirectUri: 'http://localhost' } },
}));

describe('getMe', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('GETs /api/me and returns parsed data', async () => {
    setTokenProvider(null);
    const me = { id: 'oid-1', name: 'Ada', email: 'ada@uts.edu.au', role: 'RAD_USER', conversation_id: null };
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(me), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    );
    vi.stubGlobal('fetch', fetchMock);
    await expect(getMe()).resolves.toEqual(me);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/me');
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('GET');
  });
});
