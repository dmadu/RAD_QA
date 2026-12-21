import assert from 'node:assert';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import * as entraJwt from '../support/entra-jwt';

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  conversation_id: string | null;
}

interface SailsLike {
  hooks: { http: { app: Parameters<typeof request>[0] } };
  models: {
    user: {
      count(criteria: { id: string }): PromiseLike<number>;
      findOne(criteria: { id: string }): PromiseLike<UserRow | undefined>;
      updateOne(criteria: { id: string }): { set(values: Partial<UserRow>): PromiseLike<UserRow | undefined> };
    };
  };
}

type Signer = (claims: Record<string, unknown>) => string | Promise<string>;

function getSails(): SailsLike {
  return (globalThis as unknown as { sails: SailsLike }).sails;
}

function getSigner(): Signer {
  const mod = entraJwt as unknown as Record<string, unknown>;
  const names = ['signTestToken', 'signToken', 'createTestToken', 'signEntraToken', 'makeToken', 'signJwt', 'createToken'];
  for (const n of names) {
    const fn = mod[n];
    if (typeof fn === 'function') {
      return fn as Signer;
    }
  }
  const anyFn = Object.values(mod).find((v) => typeof v === 'function');
  if (!anyFn) {
    throw new Error('No token signer exported from test/support/entra-jwt');
  }
  return anyFn as Signer;
}

async function tokenFor(oid: string, name: string, email: string): Promise<string> {
  return getSigner()({ oid, name, email, preferred_username: email });
}

function app(): Parameters<typeof request>[0] {
  return getSails().hooks.http.app;
}

describe('GET /api/me', () => {
  it('returns 401 UNAUTHENTICATED without an Authorization header', async () => {
    const res = await request(app()).get('/api/me');
    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.error.code, 'UNAUTHENTICATED');
  });

  it('returns 401 UNAUTHENTICATED with an invalid token', async () => {
    const res = await request(app()).get('/api/me').set('Authorization', 'Bearer not-a-valid-token');
    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.body.error.code, 'UNAUTHENTICATED');
  });

  it('creates a RAD_USER on first call', async () => {
    const oid = randomUUID();
    const token = await tokenFor(oid, 'First User', 'first.user@uts.edu.au');
    const res = await request(app()).get('/api/me').set('Authorization', `Bearer ${token}`);
    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(res.body, {
      id: oid,
      name: 'First User',
      email: 'first.user@uts.edu.au',
      role: 'RAD_USER',
      conversation_id: null,
    });
    assert.strictEqual(await getSails().models.user.count({ id: oid }), 1);
  });

  it('reuses the existing record on a second call without duplicates', async () => {
    const oid = randomUUID();
    const token = await tokenFor(oid, 'Repeat User', 'repeat.user@uts.edu.au');
    const first = await request(app()).get('/api/me').set('Authorization', `Bearer ${token}`);
    const second = await request(app()).get('/api/me').set('Authorization', `Bearer ${token}`);
    assert.strictEqual(first.status, 200);
    assert.strictEqual(second.status, 200);
    assert.deepStrictEqual(second.body, first.body);
    assert.strictEqual(await getSails().models.user.count({ id: oid }), 1);
  });

  it('refreshes name and email when claims change', async () => {
    const oid = randomUUID();
    const t1 = await tokenFor(oid, 'Old Name', 'old.name@uts.edu.au');
    await request(app()).get('/api/me').set('Authorization', `Bearer ${t1}`).expect(200);
    const t2 = await tokenFor(oid, 'New Name', 'new.name@uts.edu.au');
    const res = await request(app()).get('/api/me').set('Authorization', `Bearer ${t2}`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.name, 'New Name');
    assert.strictEqual(res.body.email, 'new.name@uts.edu.au');
    const row = await getSails().models.user.findOne({ id: oid });
    assert.ok(row);
    assert.strictEqual(row.name, 'New Name');
    assert.strictEqual(row.email, 'new.name@uts.edu.au');
    assert.strictEqual(await getSails().models.user.count({ id: oid }), 1);
  });

  it('preserves SUPER_ADMIN role and conversation_id', async () => {
    const oid = randomUUID();
    const token = await tokenFor(oid, 'Admin User', 'admin.user@uts.edu.au');
    await request(app()).get('/api/me').set('Authorization', `Bearer ${token}`).expect(200);
    await getSails().models.user.updateOne({ id: oid }).set({ role: 'SUPER_ADMIN', conversation_id: 'conv-123' });
    const res = await request(app()).get('/api/me').set('Authorization', `Bearer ${token}`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.role, 'SUPER_ADMIN');
    assert.strictEqual(res.body.conversation_id, 'conv-123');
  });
});
