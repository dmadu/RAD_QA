import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { USER_ROLES } from '../auth/roles';
import { useCurrentUser } from '../auth/useCurrentUser';
import { AdminOnly } from './AdminOnly';

vi.mock('../auth/useCurrentUser', () => ({
  useCurrentUser: vi.fn(),
}));

type CurrentUserState = ReturnType<typeof useCurrentUser>;

const mockedUseCurrentUser = vi.mocked(useCurrentUser);

function setState(state: { user: unknown; loading: boolean; error: unknown }): void {
  mockedUseCurrentUser.mockReturnValue(state as unknown as CurrentUserState);
}

function makeUser(role: string) {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Test User',
    email: 'test.user@uts.edu.au',
    role,
    conversation_id: null,
  };
}

function renderAdminOnly() {
  return render(
    <AdminOnly>
      <button type="button">Manage news sources</button>
    </AdminOnly>,
  );
}

describe('AdminOnly', () => {
  beforeEach(() => {
    mockedUseCurrentUser.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders children for a SUPER_ADMIN user', () => {
    setState({ user: makeUser(USER_ROLES.SUPER_ADMIN), loading: false, error: null });
    renderAdminOnly();
    expect(screen.getByRole('button', { name: 'Manage news sources' })).toBeTruthy();
  });

  it('does not render children for a RAD_USER user', () => {
    setState({ user: makeUser(USER_ROLES.RAD_USER), loading: false, error: null });
    renderAdminOnly();
    expect(screen.queryByText('Manage news sources')).toBeNull();
  });

  it('does not render children while loading', () => {
    setState({ user: null, loading: true, error: null });
    const { container } = renderAdminOnly();
    expect(screen.queryByText('Manage news sources')).toBeNull();
    expect(container.innerHTML).toBe('');
  });

  it('does not render children when there is no user', () => {
    setState({ user: null, loading: false, error: null });
    renderAdminOnly();
    expect(screen.queryByText('Manage news sources')).toBeNull();
  });

  it('does not render children in an error state', () => {
    setState({ user: null, loading: false, error: new Error('Request failed') });
    renderAdminOnly();
    expect(screen.queryByText('Manage news sources')).toBeNull();
  });

  it('does not render children for an unknown role', () => {
    setState({ user: makeUser('super_admin'), loading: false, error: null });
    renderAdminOnly();
    expect(screen.queryByText('Manage news sources')).toBeNull();
  });
});
