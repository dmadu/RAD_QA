import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./AuthProvider', () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => (
    <div data-testid="msal-provider">{children}</div>
  ),
}));

async function load(flag: boolean) {
  vi.resetModules();
  vi.doMock('../config', () => ({ E2E_AUTH_MOCK: flag, config: { e2eAuthMock: flag } }));
  const { AppAuthProvider } = await import('./AppAuthProvider');
  const { useAuth } = await import('./useAuth');
  function Probe() {
    const auth = useAuth();
    return <p>{auth.isAuthenticated ? `signed in: ${auth.account?.name ?? ''}` : 'signed out'}</p>;
  }
  return { AppAuthProvider, Probe };
}

describe('AppAuthProvider selection', () => {
  afterEach(() => {
    vi.doUnmock('../config');
  });

  it('uses MSAL AuthProvider when the flag is false', async () => {
    const { AppAuthProvider } = await load(false);
    render(
      <AppAuthProvider>
        <span>child</span>
      </AppAuthProvider>,
    );
    expect(screen.getByTestId('msal-provider')).toBeTruthy();
  });

  it('uses the e2e mock provider when the flag is true', async () => {
    const { AppAuthProvider, Probe } = await load(true);
    render(
      <AppAuthProvider>
        <Probe />
      </AppAuthProvider>,
    );
    expect(await screen.findByText('signed in: E2E Test User')).toBeTruthy();
    expect(screen.queryByTestId('msal-provider')).toBeNull();
  });
});
