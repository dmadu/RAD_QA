import assert from 'node:assert/strict';
import request from 'supertest';
import { TEST_PORT } from '../lifecycle.test';

describe('GET /api/health', () => {
  it('returns 200 with {status: ok} as JSON', async () => {
    const res = await request(`http://localhost:${TEST_PORT}`).get('/api/health');

    assert.equal(res.status, 200);
    assert.match(String(res.headers['content-type']), /application\/json/);
    assert.deepEqual(res.body, { status: 'ok' });
  });
});
