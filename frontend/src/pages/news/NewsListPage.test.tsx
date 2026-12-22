import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../api/news', () => ({
  listNews: vi.fn(),
  getNews: vi.fn(),
}));

import { listNews, type NewsItem } from '../../api/news';
import { formatPublishedDate } from '../../utils/formatPublishedDate';
import { NewsListPage } from './NewsListPage';

const mockedList = vi.mocked(listNews);

const older: NewsItem = {
  id: 1,
  title: 'Older story',
  description: 'a',
  published_date: '2024-01-10T00:00:00.000Z',
  created_date: '2024-01-10T00:00:00.000Z',
};
const newer: NewsItem = {
  id: 2,
  title: 'Newer story',
  description: 'b',
  published_date: '2024-03-15T00:00:00.000Z',
  created_date: '2024-03-15T00:00:00.000Z',
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/news']}>
      <NewsListPage />
    </MemoryRouter>,
  );
}

describe('NewsListPage', () => {
  beforeEach(() => {
    mockedList.mockReset();
  });

  it('shows an accessible loading state', () => {
    mockedList.mockReturnValueOnce(new Promise<NewsItem[]>(() => undefined));
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent(/loading news/i);
  });

  it('renders items newest first with title, formatted date and detail link', async () => {
    mockedList.mockResolvedValueOnce([older, newer]);
    renderPage();
    const list = await screen.findByRole('list', { name: /news items/i });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Newer story');
    expect(items[1]).toHaveTextContent('Older story');

    const newerLink = within(items[0]).getByRole('link', { name: 'Newer story' });
    expect(newerLink).toHaveAttribute('href', '/news/2');
    const olderLink = within(items[1]).getByRole('link', { name: 'Older story' });
    expect(olderLink).toHaveAttribute('href', '/news/1');

    const time = within(items[0]).getByText(formatPublishedDate(newer.published_date));
    expect(time.tagName).toBe('TIME');
    expect(time).toHaveAttribute('dateTime', newer.published_date);
  });

  it('shows an empty state when there are no items', async () => {
    mockedList.mockResolvedValueOnce([]);
    renderPage();
    expect(await screen.findByText(/no news items/i)).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('shows an accessible error message when the request fails', async () => {
    mockedList.mockRejectedValueOnce(new Error('boom'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not be loaded/i);
  });
});
