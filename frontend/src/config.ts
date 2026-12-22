const env = import.meta.env;

/**
 * Compile-time flag. Vite replaces the env value with a literal, so when false
 * the e2e auth mock is removed from the bundle. Never enabled by default.
 */
export const E2E_AUTH_MOCK: boolean = import.meta.env.VITE_E2E_AUTH_MOCK === 'true';

export const config = {
  entraClientId: env.VITE_ENTRA_CLIENT_ID ?? '',
  entraTenantId: env.VITE_ENTRA_TENANT_ID ?? '',
  apiScope: env.VITE_ENTRA_API_SCOPE ?? '',
  redirectUri: env.VITE_REDIRECT_URI ?? window.location.origin,
  apiBaseUrl: '/api',
  e2eAuthMock: E2E_AUTH_MOCK,
} as const;

export type AppConfig = typeof config;
