import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { DashboardPage } from './DashboardPage';
import { useCurrentUser } from '../auth/useCurrentUser';

vi.mock('../auth/useCurrentUser', () => ({ useCurrentUser: vi.fn() }));

describe('DashboardPage', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders the heading and welcome message with the user name', () => {
    vi.mocked(useCurrentUser).mockReturnValue({
      user: { id: 'oid-1', name: 'Jane Doe', email: 'jane@uts.edu.au', role: 'RAD_USER' },
      loading: false,
      error: null,
    } as unknown as ReturnType<typeof useCurrentUser>);
    render(<DashboardPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeTruthy();
    expect(screen.getByText('Welcome, Jane Doe')).toBeTruthy();
  });

  it('renders without a name while loading', () => {
    vi.mocked(useCurrentUser).mockReturnValue({
      user: null,
      loading: true,
      error: null,
    } as unknown as ReturnType<typeof useCurrentUser>);
    render(<DashboardPage />);
    expect(screen.getByText('Welcome')).toBeTruthy();
  });
});
