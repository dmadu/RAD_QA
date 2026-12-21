import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from './HomePage';
import { DashboardPage } from './DashboardPage';

interface MockAuthError {
  code: string;
  message: string;
}

interface MockAuthState {
  isAuthenticated: boolean;
  inProgress: boolean;
  login: () => Promise<void>;
  error: MockAuthError | null;
}

const loginMock = vi.fn<[], Promise<void>>(() => Promise.resolve());

let authState: MockAuthState;

vi.mock('../auth/useAuth', () => ({
  useAuth: (): MockAuthState => authState,
}));

function renderAt(path = '/'): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('HomePage', () => {
  beforeEach(() => {
    loginMock.mockClear();
    authState = { isAuthenticated: false, inProgress: false, login: loginMock, error: null };
  });

  it('renders a Login button that calls login exactly once', async () => {
    renderAt();
    const button = screen.getByRole('button', { name: 'Login' });
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('main')).toBeTruthy();
    await userEvent.click(button);
    expect(loginMock).toHaveBeenCalledTimes(1);
  });

  it('can be activated with the keyboard', async () => {
    renderAt();
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Login' }));
    await userEvent.keyboard('{Enter}');
    expect(loginMock).toHaveBeenCalledTimes(1);
  });

  it('redirects authenticated users to /dashboard', () => {
    authState = { ...authState, isAuthenticated: true };
    renderAt();
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Login' })).toBeNull();
  });

  it.each([
    ['failed sign-in', { code: 'LOGIN_FAILED', message: 'Sign-in failed. Please try again.' }],
    ['cancelled sign-in', { code: 'LOGIN_CANCELLED', message: 'Sign-in was cancelled.' }],
    [
      'backend 401',
      { code: 'UNAUTHENTICATED', message: 'Your session has expired. Please sign in again.' },
    ],
  ])('shows the %s message in an alert next to the Login button', (_label, err) => {
    authState = { ...authState, error: err };
    renderAt();
    expect(screen.getByRole('alert').textContent).toBe(err.message);
    expect(screen.getByRole('button', { name: 'Login' })).toBeTruthy();
  });

  it('renders no alert text and no chat element without an error', () => {
    renderAt();
    const alert = screen.queryByRole('alert');
    expect(alert?.textContent ?? '').toBe('');
    expect(screen.queryByText(/chat/i)).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.querySelector('[class*="chat" i], [data-testid*="chat" i]')).toBeNull();
  });

  it('shows neither the Login button nor a redirect while in progress', () => {
    authState = { ...authState, inProgress: true, isAuthenticated: true };
    renderAt();
    expect(screen.queryByRole('button', { name: 'Login' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Dashboard' })).toBeNull();
  });
});
