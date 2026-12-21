import assert from 'node:assert/strict';
import request from 'supertest';
import { getHttpApp, isRecord } from '../support/sails-app';

describe('GET /api/health', () => {
  it('returns 200 with a JSON body', async () => {
    const res = await request(getHttpApp()).get('/api/health');

    assert.equal(res.status, 200);
    assert.equal(res.type, 'application/json');
    const body: unknown = res.body;
    assert.ok(isRecord(body), 'expected a JSON object body');
  });
});
