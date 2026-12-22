import { useMemo, type ReactNode } from 'react';
import type { AccountInfo } from '@azure/msal-browser';
import { AuthContext, type AuthContextValue } from './AuthContext';

/** Unique marker; scripts/check-no-e2e-mock.mjs fails if it reaches dist. */
export const E2E_AUTH_MOCK_MARKER = 'RAD_E2E_AUTH_MOCK_MODULE_v1';

const FAKE_TOKEN = 'e2e-fake-access-token';

const FAKE_ACCOUNT: AccountInfo = {
  homeAccountId: 'e2e-home-account',
  environment: 'login.microsoftonline.com',
  tenantId: 'e2e-tenant',
  username: 'e2e.user@uts.edu.au',
  localAccountId: 'e2e-local-account',
  name: 'E2E Test User',
};

/** Test-only provider: fake signed-in account, static token, same context contract. */
export default function E2EAuthProvider({ children }: { children: ReactNode }) {
  const value = useMemo<AuthContextValue>(
    () => ({
      account: FAKE_ACCOUNT,
      isAuthenticated: true,
      inProgress: false,
      error: null,
      login: () => Promise.resolve(),
      logout: () => Promise.resolve(),
      getAccessToken: () => Promise.resolve(FAKE_TOKEN),
    }),
    [],
  );
  return (
    <AuthContext.Provider value={value}>
      <div data-e2e-auth-mock={E2E_AUTH_MOCK_MARKER} style={{ display: 'contents' }}>
        {children}
      </div>
    </AuthContext.Provider>
  );
}
