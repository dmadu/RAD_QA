import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from './AppLayout';

vi.mock('botframework-webchat', () => ({ default: () => <div data-testid="webchat" /> }));
vi.mock('../../chat/useDirectLine', () => ({
  useDirectLine: () => ({ directLine: null, status: 'idle', error: null, start: vi.fn() }),
}));
vi.mock('../../auth/useCurrentUser', () => ({
  useCurrentUser: () => ({ user: { id: 'oid-1', name: 'U', email: 'u@uts.edu.au' } }),
}));

function renderLayout() {
  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<h1>Dashboard</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('AppLayout', () => {
  it('renders main navigation and page content', () => {
    renderLayout();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('renders the collapsed chat bubble in the chat slot', () => {
    renderLayout();
    const toggle = screen.getByRole('button', { name: 'Open Copilot chat' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('chat-slot')).toContainElement(toggle);
    expect(screen.queryByTestId('webchat')).not.toBeInTheDocument();
  });
});
