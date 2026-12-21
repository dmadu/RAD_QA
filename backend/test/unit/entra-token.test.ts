import assert from 'node:assert/strict';
import { hasScope, identityFromClaims, verifyEntraAccessToken } from '../../api/lib/entra-token';
import type { EntraConfig } from '../../api/lib/entra-token';
import { extractBearerToken } from '../../api/policies/is-authenticated';
import {
  getTestJwks,
  signTestToken,
  TEST_API_CLIENT_ID,
  TEST_AUDIENCE,
  TEST_ISSUER,
  TEST_TENANT_ID
} from '../support/entra-jwt';

async function config(): Promise<EntraConfig> {
  return {
    tenantId: TEST_TENANT_ID,
    apiClientId: TEST_API_CLIENT_ID,
    issuer: TEST_ISSUER,
    audience: TEST_AUDIENCE,
    requiredScope: 'access_as_user',
    jwks: await getTestJwks()
  };
}

describe('entra-token lib', () => {
  it('checks space-delimited scopes exactly', () => {
    assert.equal(hasScope({ scp: 'a access_as_user b' }, 'access_as_user'), true);
    assert.equal(hasScope({ scp: 'access_as_user_x' }, 'access_as_user'), false);
    assert.equal(hasScope({}, 'access_as_user'), false);
  });

  it('maps claims with email fallback and requires oid', () => {
    assert.deepEqual(identityFromClaims({ oid: 'o', name: 'N', preferred_username: 'p@x' }), {
      oid: 'o',
      name: 'N',
      email: 'p@x'
    });
    assert.equal(identityFromClaims({ name: 'N' }), null);
  });

  it('returns identity for a valid token and null for garbage', async () => {
    const cfg = await config();
    const identity = await verifyEntraAccessToken(await signTestToken(), cfg);
    assert.equal(identity?.name, 'Test User');
    assert.equal(await verifyEntraAccessToken('x.y.z', cfg), null);
  });

  it('parses the Bearer scheme case-insensitively', () => {
    assert.equal(extractBearerToken('BEARER abc'), 'abc');
    assert.equal(extractBearerToken('Basic abc'), null);
    assert.equal(extractBearerToken('Bearer'), null);
    assert.equal(extractBearerToken(undefined), null);
  });
});
