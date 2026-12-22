import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardPage from './DashboardPage';
import { getDashboard, type DashboardResponse } from '../api/dashboard';

vi.mock('../api/dashboard', () => ({
  getDashboard: vi.fn(),
}));

const mockedGetDashboard = vi.mocked(getDashboard);

const data: DashboardResponse = {
  user: {
    id: 'oid-1',
    name: 'Jane Citizen',
    email: 'jane.citizen@uts.edu.au',
    role: 'RAD_USER',
    conversation_id: null,
  },
  news: [
    {
      id: 7,
      title: 'Newest headline',
      description: 'Body',
      published_date: '2024-05-02T00:00:00.000Z',
      created_date: '2024-05-02T00:00:00.000Z',
    },
    {
      id: 3,
      title: 'Older headline',
      description: 'Body',
      published_date: '2024-05-01T00:00:00.000Z',
      created_date: '2024-05-01T00:00:00.000Z',
    },
  ],
  tools: [
    {
      id: 1,
      name: 'Canvas',
      icon: 'https://example.com/canvas.png',
      link: 'https://canvas.uts.edu.au',
      created_by: 'oid-admin',
      created_date: '2024-01-01T00:00:00.000Z',
      updated_by: 'oid-admin',
      updated_date: '2024-01-01T00:00:00.000Z',
    },
  ],
};

function renderPage(): void {
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    mockedGetDashboard.mockReset();
  });

  it('shows the shared loading component while loading', () => {
    mockedGetDashboard.mockReturnValue(new Promise<DashboardResponse>(() => undefined));
    renderPage();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('shows the shared error component with the message on failure', async () => {
    mockedGetDashboard.mockRejectedValue(new Error('Dashboard unavailable'));
    renderPage();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Dashboard unavailable');
  });

  it('shows a welcome message with the user name', async () => {
    mockedGetDashboard.mockResolvedValue(data);
    renderPage();
    expect(
      await screen.findByRole('heading', { level: 1, name: /welcome, jane citizen/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /latest news/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /tools/i })).toBeInTheDocument();
  });

  it('links news items to /news/:id', async () => {
    mockedGetDashboard.mockResolvedValue(data);
    renderPage();
    const newest = await screen.findByRole('link', { name: 'Newest headline' });
    expect(newest).toHaveAttribute('href', '/news/7');
    expect(screen.getByRole('link', { name: 'Older headline' })).toHaveAttribute('href', '/news/3');
  });

  it('renders tool links with href = tool.link and icon alt = tool name', async () => {
    mockedGetDashboard.mockResolvedValue(data);
    renderPage();
    const img = await screen.findByAltText('Canvas');
    expect(img).toHaveAttribute('src', 'https://example.com/canvas.png');
    const link = img.closest('a');
    expect(link).not.toBeNull();
    expect(link).toHaveAttribute('href', 'https://canvas.uts.edu.au');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows empty messages when there is no news or tools', async () => {
    mockedGetDashboard.mockResolvedValue({ ...data, news: [], tools: [] });
    renderPage();
    expect(await screen.findByText('No news yet.')).toBeInTheDocument();
    expect(screen.getByText('No tools available.')).toBeInTheDocument();
  });
});
