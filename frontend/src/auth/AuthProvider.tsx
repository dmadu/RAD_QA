import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { clearChatHistory } from '../chat/chatHistory';

export interface AuthContextValue {
  isAuthenticated: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  getAccessToken: () => Promise<string>;
  accountName?: string | null;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  value: AuthContextValue;
  children?: ReactNode;
}

/**
 * Single place every auth implementation (AppAuthProvider, E2EAuthProvider)
 * exposes its value through, so every logout path clears chat history.
 */
export function AuthProvider({ value, children }: AuthProviderProps) {
  const innerLogout = value.logout;
  const logout = useCallback(async () => {
    clearChatHistory();
    await innerLogout();
  }, [innerLogout]);

  const wrapped = useMemo(() => ({ ...value, logout }), [value, logout]);
  return <AuthContext.Provider value={wrapped}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

export default AuthProvider;
