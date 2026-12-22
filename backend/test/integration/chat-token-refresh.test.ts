import assert from 'node:assert';
import request from 'supertest';
import { signTestJwt } from '../support/entra-jwt';

type SupertestApp = Parameters<typeof request>[0];

interface FetchCall {
  url: string;
  init: RequestInit | undefined;
}

function getApp(): SupertestApp {
  const holder = globalThis as unknown as { sails: { hooks: { http: { app: SupertestApp } } } };
  return holder.sails.hooks.http.app;
}

function headerValue(init: RequestInit | undefined, name: string): string | null {
  return new Headers(init?.headers).get(name);
}

describe('POST /api/chat/token/refresh', () => {
  const originalFetch = globalThis.fetch;
  let calls: FetchCall[] = [];
  let accessToken: string;

  function stubFetch(handler: () => Promise<Response>): void {
    calls = [];
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      calls.push({ url, init });
      return handler();
    }) as typeof fetch;
  }

  before(async () => {
    accessToken = await signTestJwt();
  });

  beforeEach(() => {
    calls = [];
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  describe('401', () => {
    it('rejects a request without an Authorization header', async () => {
      const res = await request(getApp()).post('/api/chat/token/refresh').send({ token: 'dl-old' });
      assert.strictEqual(res.status, 401);
      assert.strictEqual(res.body.error.code, 'UNAUTHENTICATED');
    });

    it('rejects a request with an invalid JWT', async () => {
      const res = await request(getApp())
        .post('/api/chat/token/refresh')
        .set('Authorization', 'Bearer not-a-valid-jwt')
        .send({ token: 'dl-old' });
      assert.strictEqual(res.status, 401);
      assert.strictEqual(res.body.error.code, 'UNAUTHENTICATED');
    });
  });

  describe('400', () => {
    it('rejects a missing token without calling Direct Line', async () => {
      stubFetch(async () => new Response('{}', { status: 200 }));
      const res = await request(getApp())
        .post('/api/chat/token/refresh')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({});
      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.error.code, 'VALIDATION_ERROR');
      assert.strictEqual(calls.filter((c) => c.url.includes('/tokens/refresh')).length, 0);
    });

    it('rejects an empty token without calling Direct Line', async () => {
      stubFetch(async () => new Response('{}', { status: 200 }));
      const res = await request(getApp())
        .post('/api/chat/token/refresh')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ token: '' });
      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.error.code, 'VALIDATION_ERROR');
      assert.strictEqual(calls.filter((c) => c.url.includes('/tokens/refresh')).length, 0);
    });
  });

  describe('200', () => {
    it('returns the refreshed token', async () => {
      stubFetch(
        async () =>
          new Response(JSON.stringify({ conversationId: 'conv-1', token: 'dl-new', expires_in: 3600 }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
      );
      const res = await request(getApp())
        .post('/api/chat/token/refresh')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ token: 'dl-old' });

      assert.strictEqual(res.status, 200);
      assert.deepStrictEqual(res.body, { token: 'dl-new', conversation_id: 'conv-1', expires_in: 3600 });

      const refreshCalls = calls.filter((c) => c.url.endsWith('/tokens/refresh'));
      assert.strictEqual(refreshCalls.length, 1);
      assert.strictEqual(refreshCalls[0]?.init?.method, 'POST');
      assert.strictEqual(headerValue(refreshCalls[0]?.init, 'Authorization'), 'Bearer dl-old');
    });
  });

  describe('502', () => {
    it('maps an upstream non-2xx response to UPSTREAM_ERROR', async () => {
      stubFetch(async () => new Response('{"error":"secret upstream detail"}', { status: 403 }));
      const res = await request(getApp())
        .post('/api/chat/token/refresh')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ token: 'dl-old' });
      assert.strictEqual(res.status, 502);
      assert.strictEqual(res.body.error.code, 'UPSTREAM_ERROR');
      const serialized = JSON.stringify(res.body);
      assert.ok(!serialized.includes('dl-old'));
      assert.ok(!serialized.includes('secret upstream detail'));
    });

    it('maps a fetch rejection to UPSTREAM_ERROR', async () => {
      stubFetch(async () => {
        throw new TypeError('fetch failed');
      });
      const res = await request(getApp())
        .post('/api/chat/token/refresh')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ token: 'dl-old' });
      assert.strictEqual(res.status, 502);
      assert.strictEqual(res.body.error.code, 'UPSTREAM_ERROR');
    });
  });
});
