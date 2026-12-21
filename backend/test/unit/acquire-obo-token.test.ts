import assert from 'node:assert/strict';
import { AuthError, InteractionRequiredAuthError } from '@azure/msal-node';
import {
  acquireOboToken,
  mapMsalError,
  resetOboClient,
  setOboClientFactory,
  type OboClient,
} from '../../api/lib/obo';

describe('acquire-obo-token mapping', () => {
  afterEach(() => {
    resetOboClient();
  });

  it('maps InteractionRequiredAuthError to CONSENT_REQUIRED', () => {
    assert.equal(mapMsalError(new InteractionRequiredAuthError('interaction_required')), 'CONSENT_REQUIRED');
  });

  it('maps consent_required to CONSENT_REQUIRED', () => {
    assert.equal(mapMsalError(new AuthError('consent_required')), 'CONSENT_REQUIRED');
  });

  it('maps AADSTS65001 messages to CONSENT_REQUIRED', () => {
    assert.equal(
      mapMsalError(new AuthError('invalid_resource', 'AADSTS65001: consent missing')),
      'CONSENT_REQUIRED',
    );
  });

  it('maps invalid_grant and generic errors to UPSTREAM_ERROR', () => {
    assert.equal(mapMsalError(new AuthError('invalid_grant', 'bad grant')), 'UPSTREAM_ERROR');
    assert.equal(mapMsalError(new Error('boom')), 'UPSTREAM_ERROR');
  });

  it('creates the client once and maps results', async () => {
    let created = 0;
    let mode: 'ok' | 'consent' | 'grant' | 'null' = 'ok';
    const client: OboClient = {
      acquireTokenOnBehalfOf: async () => {
        if (mode === 'consent') throw new AuthError('consent_required');
        if (mode === 'grant') throw new AuthError('invalid_grant');
        if (mode === 'null') return null;
        return { accessToken: 'obo-token' };
      },
    };
    setOboClientFactory(() => {
      created += 1;
      return client;
    });

    assert.deepEqual(await acquireOboToken('user-token', ['scope']), { ok: true, accessToken: 'obo-token' });
    mode = 'consent';
    assert.deepEqual(await acquireOboToken('user-token', ['scope']), { ok: false, code: 'CONSENT_REQUIRED' });
    mode = 'grant';
    assert.deepEqual(await acquireOboToken('user-token', ['scope']), { ok: false, code: 'UPSTREAM_ERROR' });
    mode = 'null';
    assert.deepEqual(await acquireOboToken('user-token', ['scope']), { ok: false, code: 'UPSTREAM_ERROR' });
    assert.equal(created, 1);
  });
});
