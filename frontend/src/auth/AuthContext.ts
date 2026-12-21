import { createContext } from 'react';

export interface AuthAccount {
  oid: string;
  name: string;
  email: string;
}

export interface AuthContextValue {
  login: () => Promise<void>;
  logout: () => Promise<void>;
  authError: string | null;
  clearAuthError: () => void;
  isAuthenticated: boolean;
  /** True once handleRedirectPromise has settled. */
  isReady: boolean;
  account: AuthAccount | null;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
