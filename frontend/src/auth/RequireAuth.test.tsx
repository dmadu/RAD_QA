import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RequireAuth } from './RequireAuth';

interface MockAuthState {
  isAuthenticated: boolean;
  inProgress: boolean;
}

let authState: MockAuthState;

vi.mock('./useAuth', () => ({
  useAuth: (): MockAuthState => authState,
}));

function renderGuarded(): void {
  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route path="/" element={<p>Home route</p>} />
        <Route element={<RequireAuth />}>
          <Route path="/dashboard" element={<p>Protected content</p>} />
        </Route>
        <Route
          path="/children"
          element={
            <RequireAuth>
              <p>Child content</p>
            </RequireAuth>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('RequireAuth', () => {
  beforeEach(() => {
    authState = { isAuthenticated: false, inProgress: false };
  });

  it('redirects unauthenticated users to /', () => {
    renderGuarded();
    expect(screen.getByText('Home route')).toBeTruthy();
    expect(screen.queryByText('Protected content')).toBeNull();
  });

  it('renders the protected child for authenticated users', () => {
    authState = { isAuthenticated: true, inProgress: false };
    renderGuarded();
    expect(screen.getByText('Protected content')).toBeTruthy();
  });

  it('supports children usage', () => {
    authState = { isAuthenticated: true, inProgress: false };
    render(
      <MemoryRouter>
        <RequireAuth>
          <p>Child content</p>
        </RequireAuth>
      </MemoryRouter>,
    );
    expect(screen.getByText('Child content')).toBeTruthy();
  });

  it('does not redirect while auth is in progress', () => {
    authState = { isAuthenticated: false, inProgress: true };
    renderGuarded();
    expect(screen.queryByText('Home route')).toBeNull();
    expect(screen.queryByText('Protected content')).toBeNull();
  });
});
