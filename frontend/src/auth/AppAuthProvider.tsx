import { lazy, Suspense, type ReactNode } from 'react';
import { E2E_AUTH_MOCK } from '../config';
import { AuthProvider } from './AuthProvider';

// Compile-time gate: when the flag is false this branch and the import are removed.
const E2EAuthProvider = E2E_AUTH_MOCK ? lazy(() => import('./E2EAuthProvider')) : null;

/** Mounts MSAL normally, or the e2e mock when VITE_E2E_AUTH_MOCK=true at build time. */
export function AppAuthProvider({ children }: { children: ReactNode }) {
  if (E2EAuthProvider) {
    return (
      <Suspense fallback={null}>
        <E2EAuthProvider>{children}</E2EAuthProvider>
      </Suspense>
    );
  }
  return <AuthProvider>{children}</AuthProvider>;
}
