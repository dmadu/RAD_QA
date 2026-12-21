import { describe, expect, it, vi } from 'vitest';
import { API_SCOPES, buildMsalConfig } from './msalConfig';

vi.mock('../config', () => ({
  config: {
    apiBaseUrl: '/api',
    entra: {
      clientId: 'client-123',
      tenantId: 'tenant-456',
      apiScope: 'api://api-789/access_as_user',
      redirectUri: 'http://localhost:5173',
    },
  },
}));

describe('msalConfig', () => {
  it('builds config from src/config.ts', () => {
    const cfg = buildMsalConfig();
    expect(cfg.auth.clientId).toBe('client-123');
    expect(cfg.auth.authority).toBe('https://login.microsoftonline.com/tenant-456');
    expect(cfg.auth.redirectUri).toBe('http://localhost:5173');
    expect(cfg.cache?.cacheLocation).toBe('sessionStorage');
  });

  it('exposes the API scope', () => {
    expect(API_SCOPES).toEqual(['api://api-789/access_as_user']);
  });
});
