import assert from 'node:assert/strict';

import {
  DirectLineUpstreamError,
  generateToken,
  readDirectLineConfig,
  refreshToken,
} from '../../api/lib/direct-line';

interface RecordedCall {
  url: string;
  init: RequestInit | undefined;
}

function headerValue(init: RequestInit | undefined, name: string): string | null {
  return new Headers(init?.headers).get(name);
}

describe('lib/direct-line', () => {
  const originalFetch = globalThis.fetch;
  let calls: RecordedCall[];

  function stubFetch(impl: () => Promise<Response>): void {
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      calls.push({ url, init });
      return impl();
    }) as typeof fetch;
  }

  beforeEach(() => {
    calls = [];
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  describe('refreshToken', () => {
    it('posts to /v3/directline/tokens/refresh with the token as Bearer and normalizes the result', async () => {
      stubFetch(async () =>
        new Response(
          JSON.stringify({ token: 'new-token', conversationId: 'conv-1', expires_in: 1800, extra: 'ignored' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      const result = await refreshToken('old-token', { endpoint: 'https://dl.example.test/' });

      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, 'https://dl.example.test/v3/directline/tokens/refresh');
      assert.equal(calls[0].init?.method, 'POST');
      assert.equal(headerValue(calls[0].init, 'authorization'), 'Bearer old-token');
      assert.deepEqual(result, { token: 'new-token', conversationId: 'conv-1', expiresIn: 1800 });
    });

    it('defaults to the public Direct Line endpoint', async () => {
      stubFetch(async () =>
        new Response(JSON.stringify({ token: 't', conversationId: 'c', expires_in: 3600 }), { status: 200 }),
      );