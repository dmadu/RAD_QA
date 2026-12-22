import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HomePageModule from './HomePage';

vi.mock('@azure/msal-react', () => ({
  useMsal: () => ({ instance: { loginRedirect: vi.fn() }, inProgress: 'none', accounts: [] }),
  useIsAuthenticated: () => false,
  AuthenticatedTemplate: () => null,
  UnauthenticatedTemplate: ({ children }: { children: unknown }) => children,
}));

describe('HomePage chat bubble', () => {
  it('does not render the Copilot chat bubble', () => {
    const HomePage = HomePageModule;
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('button', { name: /copilot chat/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /copilot chat/i })).not.toBeInTheDocument();
  });
});
