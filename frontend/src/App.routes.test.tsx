import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { AppRoutes } from './App';
import { useAuth } from './auth/useAuth';
import { useCurrentUser } from './auth/useCurrentUser';

vi.mock('./auth/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('./auth/useCurrentUser', () => ({ useCurrentUser: vi.fn() }));

const noop = vi.fn(() => Promise.resolve());

function mockAuthenticated(isAuthenticated: boolean): void {
  vi.mocked(useAuth).mockReturnValue({
    isAuthenticated,
    isLoading: false,
    inProgress: 'none',
    account: isAuthenticated ? { name: 'Jane Doe', username: 'jane@uts.edu.au' } : null,
    login: noop,
    logout: noop,
    getAccessToken: vi.fn(() => Promise.resolve('token')),
  } as unknown as ReturnType<typeof useAuth>);
  vi.mocked(useCurrentUser).mockReturnValue({
    user: isAuthenticated
      ? { id: 'oid-1', name: 'Jane Doe', email: 'jane@uts.edu.au', role: 'RAD_USER' }
      : null,
    loading: false,
    error: null,
  } as unknown as ReturnType<typeof useCurrentUser>);
}

function LocationProbe(): JSX.Element {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function renderAt(path: string): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
      <LocationProbe />
    </MemoryRouter>,
  );
}

const PROTECTED: ReadonlyArray<[string, string]> = [
  ['/dashboard', 'Dashboard'],
  ['/proposals', 'My Proposals'],
  ['/fast-track', 'Fast Track'],
  ['/news', 'News'],
  ['/news/42', 'News item'],
  ['/tools', 'Technology Tools'],
  ['/knowledge-base', 'Knowledge Base'],
];

describe('protected routes', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  describe('when unauthenticated', () => {
    beforeEach(() => {
      mockAuthenticated(false);
    });

    it.each(PROTECTED)('redirects %s to the home page', (path) => {
      renderAt(path);
      expect(screen.getByTestId('location').textContent).toBe('/');
      expect(screen.queryByRole('navigation', { name: 'Primary' })).toBeNull();
    });
  });

  describe('when authenticated', () => {
    beforeEach(() => {
      mockAuthenticated(true);
    });

    it.each(PROTECTED)('renders %s inside AppLayout with a single h1', (path, heading) => {
      renderAt(path);
      expect(screen.getByTestId('location').textContent).toBe(path);
      expect(screen.getByRole('navigation', { name: 'Primary' })).toBeTruthy();
      const main = screen.getByRole('main');
      expect(within(main).getByRole('heading', { level: 1, name: heading })).toBeTruthy();
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    });

    it('shows the dashboard welcome message with the user name', () => {
      renderAt('/dashboard');
      const main = screen.getByRole('main');
      expect(within(main).getByText('Welcome, Jane Doe')).toBeTruthy();
    });

    it('marks the active nav link with aria-current="page"', () => {
      renderAt('/tools');
      const nav = screen.getByRole('navigation', { name: 'Primary' });
      expect(
        within(nav).getByRole('link', { name: 'Technology Tools' }).getAttribute('aria-current'),
      ).toBe('page');
    });
  });
});
