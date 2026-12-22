import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppLayout, MAIN_CONTENT_ID } from './AppLayout';
import { useAuth } from '../../auth/useAuth';
import { useCurrentUser } from '../../auth/useCurrentUser';

vi.mock('../../auth/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('../../auth/useCurrentUser', () => ({ useCurrentUser: vi.fn() }));

const logout = vi.fn(() => Promise.resolve());

function mockAuth(): void {
  vi.mocked(useAuth).mockReturnValue({
    isAuthenticated: true,
    isLoading: false,
    logout,
  } as unknown as ReturnType<typeof useAuth>);
}

function mockUser(name: string | null): void {
  vi.mocked(useCurrentUser).mockReturnValue({
    user: name === null ? null : { id: 'oid-1', name, email: 'jane@uts.edu.au', role: 'RAD_USER' },
    loading: name === null,
    error: null,
  } as unknown as ReturnType<typeof useCurrentUser>);
}

function renderLayout(path = '/dashboard'): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<h1>Dashboard</h1>} />
          <Route path="/news" element={<h1>News</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('AppLayout', () => {
  beforeEach(() => {
    logout.mockClear();
    mockAuth();
    mockUser('Jane Doe');
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the landmarks', () => {
    renderLayout();
    expect(screen.getByRole('banner')).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeTruthy();
    expect(screen.getByRole('main')).toBeTruthy();
    expect(screen.getByRole('contentinfo')).toBeTruthy();
  });

  it('renders the routed page inside main', () => {
    renderLayout();
    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1, name: 'Dashboard' })).toBeTruthy();
  });

  it('has a skip link targeting the main element', () => {
    renderLayout();
    const main = screen.getByRole('main');
    const skip = screen.getByRole('link', { name: /skip to main content/i });
    expect(main.id).toBe(MAIN_CONTENT_ID);
    expect(skip.getAttribute('href')).toBe(`#${main.id}`);
    expect(main.getAttribute('tabindex')).toBe('-1');
  });

  it('shows the signed-in user name', () => {
    renderLayout();
    const banner = screen.getByRole('banner');
    expect(within(banner).getByText('Jane Doe')).toBeTruthy();
  });

  it('renders without a name while the user is loading', () => {
    mockUser(null);
    renderLayout();
    expect(screen.queryByTestId('current-user-name')).toBeNull();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
  });

  it('calls the auth sign-out function', () => {
    renderLayout();
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('renders the breadcrumb and chat slots', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<h1>Dashboard</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(container.querySelector('[data-slot="breadcrumb"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="chat"]')).not.toBeNull();
  });

  it('renders all six nav links with correct hrefs', () => {
    renderLayout();
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    const expected: ReadonlyArray<[string, string]> = [
      ['Dashboard', '/dashboard'],
      ['My Proposals', '/proposals'],
      ['Fast Track', '/fast-track'],
      ['News', '/news'],
      ['Technology Tools', '/tools'],
      ['Knowledge Base', '/knowledge-base'],
    ];
    expect(within(nav).getAllByRole('link')).toHaveLength(6);
    for (const [label, href] of expected) {
      expect(within(nav).getByRole('link', { name: label }).getAttribute('href')).toBe(href);
    }
  });

  it('marks the active nav link with aria-current="page"', () => {
    renderLayout('/news');
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(nav).getByRole('link', { name: 'News' }).getAttribute('aria-current')).toBe(
      'page',
    );
    expect(
      within(nav).getByRole('link', { name: 'Dashboard' }).getAttribute('aria-current'),
    ).toBeNull();
  });
});
