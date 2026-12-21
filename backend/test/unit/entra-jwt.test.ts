import assert from 'node:assert/strict';
import { createLocalJWKSet, decodeProtectedHeader, jwtVerify } from 'jose';
import {
  getTestJwks,
  signEntraToken,
  TEST_AUDIENCE,
  TEST_ISSUER,
  TEST_KID,
  TEST_SCOPE,
  TEST_TENANT_ID,
} from '../support/entra-jwt';

describe('Entra JWT test utility', () => {
  it('signs tokens that verify against its own JWKS with Entra-like defaults', async () => {
    const token = await signEntraToken();
    const jwks = createLocalJWKSet(await getTestJwks());

    const { payload, protectedHeader } = await jwtVerify(token, jwks, {
      issuer: TEST_ISSUER,
      audience: TEST_AUDIENCE,
    });

    assert.equal(protectedHeader.alg, 'RS256');
    assert.equal(protectedHeader.kid, TEST_KID);
    assert.equal(payload.tid, TEST_TENANT_ID);
    assert.equal(payload.scp, TEST_SCOPE);
    assert.equal(typeof payload.oid, 'string');
    assert.equal(typeof payload.name, 'string');
    assert.equal(typeof payload.preferred_username, 'string');
    assert.equal(typeof payload.iat, 'number');
    assert.equal(typeof payload.exp, 'number');
  });

  it('allows claims and kid to be overridden', async () => {
    const token = await signEntraToken({ oid: 'fixed-oid', scp: 'other' }, { kid: 'other-kid' });
    assert.equal(decodeProtectedHeader(token).kid, 'other-kid');

    const own = await signEntraToken({ oid: 'fixed-oid', scp: 'other' });
    const { payload } = await jwtVerify(own, createLocalJWKSet(await getTestJwks()));
    assert.equal(payload.oid, 'fixed-oid');
    assert.equal(payload.scp, 'other');
  });

  it('produces expired tokens that fail verification', async () => {
    const token = await signEntraToken({}, { expired: true });
    await assert.rejects(
      jwtVerify(token, createLocalJWKSet(await getTestJwks())),
      (err: unknown) => {
        assert.equal((err as { code?: unknown }).code, 'ERR_JWT_EXPIRED');
        return true;
      },
    );
  });
});
