import assert from 'node:assert/strict';
import request from 'supertest';
import { AuthError } from '@azure/msal-node';
import { resetOboClient, setOboClientFactory, type OboClient } from '../../api/lib/obo';
import { signTestToken } from '../support/entra-jwt';

const OBO_TOKEN = 'obo-access-token-123';
const TEST_SECRET = 'test-client-secret-value';
const GRAPH_ME = { id: 'graph-oid', displayName: 'Test User', mail: 'test@uts.edu.au' };

function app(): Parameters<typeof request>[0] {
  return sails.hooks.http.app as Parameters<typeof request>[0];
}

function useClient(client: OboClient): void {
  setOboClientFactory(() => client);
}

describe('GET /api/me/graph', () => {
  const originalFetch = globalThis.fetch;
  let entra: Record<string, unknown>;
  let originalSecret: unknown;

  beforeEach(() => {
    entra = (sails.config.custom as unknown as { entra: Record<string, unknown> }).entra;
    originalSecret = entra.apiClientSecret;
    entra.apiClientSecret = TEST_SECRET;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    entra.apiClientSecret = originalSecret;
    resetOboClient();
  });

  function assertNoLeak(text: string, userToken: string): void {
    assert.ok(!text.includes(userToken));
    assert.ok(!text.includes(OBO_TOKEN));
    assert.ok(!text.includes(TEST_SECRET));
  }

  it('returns 401 without a token', async () => {
    const res = await request(app()).get('/api/me/graph');
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHENTICATED');
  });

  it('returns