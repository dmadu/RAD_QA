import assert from 'node:assert/strict';
import request from 'supertest';
import { getHttpApp, TEST_PROTECTED_ROUTE } from '../support/sails-app';
import { DEFAULT_CLAIMS, generateOtherPrivateKey, signTestToken } from '../support/entra-jwt';

interface ErrorBody {
  error: { code: string; message: string };
}

function assertNoCookie(res: request.Response): void {
  assert.equal(res.headers['set-cookie'], undefined);
}

async function expect401(authorization?: string): Promise<void> {
  let req = request(getHttpApp()).get(TEST_PROTECTED_ROUTE);
  if (authorization !== undefined) {
    req = req.set('Authorization', authorization);
  }
  const res = await req;
  assert.equal(res.status, 401);
  assert.equal((res.body as ErrorBody).error.code, 'UNAUTHENTICATED');
  assertNoCookie(res);
}

describe('is-authenticated policy', () => {
  it('returns 401 without Authorization header', async () => {
    await expect401();
  });

  it('returns 401 for non-Bearer scheme', async () => {
    await expect401(`Basic ${await signTestToken()}`);
  });

  it('returns 401 for empty Bearer token', async () => {
    await expect401('Bearer ');
  });

  it('returns 401 for a malformed token', async () => {
    await expect401('Bearer not-a-jwt');
  });

  it('returns 401 for a tampered payload', async () => {
    const [h, , s] = (await signTestToken()).split('.');
    const payload = Buffer.from(JSON.stringify({ ...DEFAULT_CLAIMS, oid: 'evil' })).toString('base64url');
    await expect401(`Bearer ${h}.${payload}.${s}`);
  });

  it('returns 401 for a token signed with a different key', async () => {
    await expect401(`Bearer ${await signTestToken({ privateKey: await generateOtherPrivateKey() })}`);
  });

  it('returns 401 for an expired token', async () => {
    const exp = Math.floor(Date.now() / 1000) - 600;
    await expect401(`Bearer ${await signTestToken({ expiresIn: exp })}`);
  });

  it('returns 401 for wrong audience', async () => {
    await expect401(`Bearer ${await signTestToken({ audience: 'api://other' })}`);
  });

  it('returns 401 for wrong issuer', async () => {
    await expect401(`Bearer ${await signTestToken({ issuer: 'https://evil.example.com/v2.0' })}`);
  });

  it('returns 401 when access_as_user scope is missing', async () => {
    await expect401(`Bearer ${await signTestToken({ claims: { scp: 'User.Read' } })}`);
  });

  it('returns 401 when oid is missing', async () => {
    await expect401(`Bearer ${await signTestToken({ claims: { oid: undefined } })}`);
  });

  it('returns 200 and attaches identity for a valid token (case-insensitive scheme)', async () => {
    const token = await signTestToken({ claims: { scp: 'openid access_as_user' } });
    const res = await request(getHttpApp()).get(TEST_PROTECTED_ROUTE).set('Authorization', `bearer ${token}`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      identity: { oid: DEFAULT_CLAIMS.oid, name: 'Test User', email: 'test.user@uts.edu.au' }
    });
    assertNoCookie(res);
  });

  it('falls back to preferred_username for email', async () => {
    const token = await signTestToken({ claims: { email: undefined, preferred_username: 'pref@uts.edu.au' } });
    const res = await request(getHttpApp()).get(TEST_PROTECTED_ROUTE).set('Authorization', `Bearer ${token}`);
    assert.equal(res.status, 200);
    assert.equal((res.body as { identity: { email: string } }).identity.email, 'pref@uts.edu.au');
  });

  it('keeps GET /api/health public', async () => {
    const res = await request(getHttpApp()).get('/api/health');
    assert.equal(res.status, 200);
    assertNoCookie(res);
  });
});
