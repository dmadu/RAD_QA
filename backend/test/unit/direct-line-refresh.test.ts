import assert from 'node:assert';
import {
  buildRefreshUrl,
  DirectLineRefreshError,
  refreshDirectLineToken,
} from '../../api/lib/direct-line-refresh';

const BASE = 'https://dl.example.test/v3/directline';

function fakeFetch(handler: (url: string, init?: RequestInit) => Promise<Response>): {
  fetchImpl: typeof fetch;
  calls: Array<{ url: string; init: RequestInit | undefined }>;
} {
  const calls: Array<{ url: string; init: RequestInit | undefined }> = [];
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    calls.push({ url, init });
    return handler(url, init);
  }) as typeof fetch;
  return { fetchImpl, calls };
}

describe('lib/direct-line-refresh', () => {
  it('builds the refresh URL without duplicate slashes', () => {
    assert.strictEqual(buildRefreshUrl(`${BASE}/`), `${BASE}/tokens/refresh`);
  });

  it('posts the token as Bearer and maps the response', async () => {
    const { fetchImpl, calls } = fakeFetch(
      async () => new Response(JSON.stringify({ conversationId: 'c1', token: 't2', expires_in: 1800 }), { status: 200 }),
    );
    const result = await refreshDirectLineToken('t1', { baseUrl: BASE, fetchImpl });
    assert.deepStrictEqual(result, { token: 't2', conversation_id: 'c1', expires_in: 1800 });
    assert.strictEqual(calls.length, 1);
    assert.strictEqual(calls[0]?.url, `${BASE}/tokens/refresh`);
    assert.strictEqual(calls[0]?.init?.method, 'POST');
    assert.strictEqual(new Headers(calls[0]?.init?.headers).get('Authorization'), 'Bearer t1');
  });

  it('throws DirectLineRefreshError on non-2xx without leaking the token', async () => {
    const { fetchImpl } = fakeFetch(async () => new Response('nope', { status: 500 }));
    await assert.rejects(refreshDirectLineToken('secret-token', { baseUrl: BASE, fetchImpl }), (err: unknown) => {
      assert.ok(err instanceof DirectLineRefreshError);
      assert.strictEqual(err.status, 500);
      assert.ok(!err.message.includes('secret-token'));
      return true;
    });
  });

  it('throws DirectLineRefreshError on network failure', async () => {
    const { fetchImpl } = fakeFetch(async () => {
      throw new TypeError('fetch failed');
    });
    await assert.rejects(refreshDirectLineToken('t1', { baseUrl: BASE, fetchImpl }), DirectLineRefreshError);
  });

  it('throws DirectLineRefreshError on an invalid JSON body', async () => {
    const { fetchImpl } = fakeFetch(async () => new Response('not json', { status: 200 }));
    await assert.rejects(refreshDirectLineToken('t1', { baseUrl: BASE, fetchImpl }), DirectLineRefreshError);
  });

  it('throws DirectLineRefreshError when required fields are missing', async () => {
    const { fetchImpl } = fakeFetch(async () => new Response(JSON.stringify({ token: 't2' }), { status: 200 }));
    await assert.rejects(refreshDirectLineToken('t1', { baseUrl: BASE, fetchImpl }), DirectLineRefreshError);
  });
});
