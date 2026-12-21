import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { MsalProvider } from '@azure/msal-react';
import type { AccountInfo, IPublicClientApplication } from '@azure/msal-browser';
import { setTokenProvider, setUnauthorizedHandler } from '../api/client';
import { AuthContext, type AuthAccount, type AuthContextValue } from './AuthContext';
import { SESSION_INVALID_MESSAGE, mapAuthError } from './authErrors';
import { clearCurrentUserCache } from './currentUserCache';
import { API_SCOPES, getMsalInstance } from './msalConfig';

export interface AuthProviderProps {
  children: ReactNode;
  /** Optional instance, injected by tests. */
  instance?: IPublicClientApplication;
}

function claimString(account: AccountInfo, key: string): string | undefined {
  const value: unknown = account.idTokenClaims?.[key];
  return typeof value === 'string' && value !== '' ? value : undefined;
}

function toAuthAccount(account: AccountInfo | null): AuthAccount | null {
  if (!account) return null;
  return {
    oid: claimString(account, 'oid') ?? account.localAccountId,
    name: account.name ?? claimString(account, 'name') ?? '',
    email: claimString(account, 'email') ?? claimString(account, 'preferred_username') ?? account.username,
  };
}

export function AuthProvider({ children, instance }: AuthProviderProps): JSX.Element {
  const msal = useMemo<IPublicClientApplication>(() => instance ?? getMsalInstance(), [instance]);
  const [activeAccount, setActiveAccountState] = useState<AccountInfo | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const run = async (): Promise<void> => {
      try {
        await msal.initialize();
        const result = await msal.handleRedirectPromise();
        if (result?.account) {
          msal.setActiveAccount(result.account);
        } else if (!msal.getActiveAccount()) {
          const first = msal.getAllAccounts()[0];
          if (first) msal.setActiveAccount(first);
        }
      } catch (err: unknown) {
        if (!cancelled) setAuthError(mapAuthError(err));
      }
      if (!cancelled) {
        setActiveAccountState(msal.getActiveAccount());
        setIsReady(true);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [msal]);

  useEffect(() => {
    setTokenProvider(async () => {
      const account = msal.getActiveAccount();
      if (!account) {
        throw new Error('You are not signed in.');
      }
      try {
        const result = await msal.acquireTokenSilent({ scopes: API_SCOPES, account });
        return result.accessToken;
      } catch (err: unknown) {
        await msal.acquireTokenRedirect({ scopes: API_SCOPES, account }).catch(() => undefined);
        throw new Error(mapAuthError(err));
      }
    });

    setUnauthorizedHandler(() => {
      setAuthError(SESSION_INVALID_MESSAGE);
      clearCurrentUserCache();
      const account = msal.getActiveAccount();
      setActiveAccountState(null);
      // Clears the MSAL cache without navigating away from the app.
      void msal
        .logoutRedirect({ account: account ?? undefined, onRedirectNavigate: () => false })
        .catch(() => undefined);
    });

    return () => {
      setTokenProvider(null);
      setUnauthorizedHandler(null);
    };
  }, [msal]);

  const login = useCallback(async (): Promise<void> => {
    setAuthError(null);
    try {
      await msal.loginRedirect({ scopes: API_SCOPES });
    } catch (err: unknown) {
      setAuthError(mapAuthError(err));
    }
  }, [msal]);

  const logout = useCallback(async (): Promise<void> => {
    setAuthError(null);
    clearCurrentUserCache();
    const account = msal.getActiveAccount();
    setActiveAccountState(null);
    try {
      await msal.logoutRedirect({
        account: account ?? undefined,
        postLogoutRedirectUri: `${window.location.origin}/`,
      });
    } catch (err: unknown) {
      setAuthError(mapAuthError(err));
    }
  }, [msal]);

  const clearAuthError = useCallback((): void => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(() => {
    const account = toAuthAccount(activeAccount);
    return {
      login,
      logout,
      authError,
      clearAuthError,
      isAuthenticated: account !== null,
      isReady,
      account,
    };
  }, [activeAccount, authError, clearAuthError, isReady, login, logout]);

  return (
    <MsalProvider instance={msal}>
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    </MsalProvider>
  );
}
