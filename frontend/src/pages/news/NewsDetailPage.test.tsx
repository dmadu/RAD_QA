import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../api/news', () => ({
  listNews: vi.fn(),
  getNews: vi.fn(),
}));

import { getNews, type NewsItem } from '../../api/news';
import { ApiError } from '../../api/client';
import { Breadcrumb } from '../../components/breadcrumb/Breadcrumb';
import { BreadcrumbProvider } from '../../components/breadcrumb/BreadcrumbProvider';
import { formatPublishedDate } from '../../utils/formatPublishedDate';
import { NewsDetailPage } from './NewsDetailPage';

const mockedGet = vi.mocked(getNews);

const item: NewsItem = {
  id: 5,
  title: 'Library opening hours',
  description: 'The library will open late on Friday.',
  published_date: '2024-04-02T01:30:00.000Z',
  created_date: '2024-04-02T02:00:00.000Z',
};

function makeApiError(status: number, code: string): ApiError {
  const err = Object.create(ApiError.prototype) as ApiError;
  Object.assign(err, { status, code, message: code, name: 'ApiError' });
  return err;
}

function renderAt(path: string, withBreadcrumb = false) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <BreadcrumbProvider>
        {withBreadcrumb && <Breadcrumb />}
        <Routes>
          <Route path="/news/:id" element={<NewsDetailPage />} />
          <Route path="/news" element={<p>News list</p>} />
        </Routes>
      </BreadcrumbProvider>
    </MemoryRouter>,
  );
}

describe('NewsDetailPage', () => {
  beforeEach(() => {
    mockedGet.mockReset();
  });

  it('requests the item for the route id and shows a loading state', () => {
    mockedGet.mockReturnValueOnce(new Promise<NewsItem>(() => undefined));
    renderAt('/news/5');
    expect(mockedGet).toHaveBeenCalledWith('5');
    expect(screen.getByRole('status')).toHaveTextContent(/loading/i);
  });

  it('renders title, formatted date and description', async () => {
    mockedGet.mockResolvedValueOnce(item);
    renderAt('/news/5');
    expect(await screen.findByRole('heading', { level: 1, name: item.title })).toBeInTheDocument();
    const time = screen.getByText(formatPublishedDate(item.published_date));
    expect(time.tagName).toBe('TIME');
    expect(time).toHaveAttribute('dateTime', item.published_date);
    expect(screen.getByText(item.description)).toBeInTheDocument();
  });

  it('renders HTML in the description as literal text', async () => {
    const html = '<script>alert(1)</script><b>bold</b><img src=x onerror="alert(2)">';
    mockedGet.mockResolvedValueOnce({ ...item, description: html });
    const { container } = renderAt('/news/5');
    const description = await screen.findByTestId('news-description');
    expect(description.textContent).toBe(html);
    expect(description.children).toHaveLength(0);
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });

  it('shows an accessible not-found message with a link to the list on 404', async () => {
    mockedGet.mockRejectedValueOnce(makeApiError(404, 'NOT_FOUND'));
    renderAt('/news/999');
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByRole('heading', { name: /not found/i })).toBeInTheDocument();
    expect(within(alert).getByRole('link', { name: /back to news/i })).toHaveAttribute(
      'href',
      '/news',
    );
  });

  it('shows a generic error for non-404 failures', async () => {
    mockedGet.mockRejectedValueOnce(makeApiError(500, 'SERVER_ERROR'));
    renderAt('/news/5');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/could not be loaded/i);
    expect(screen.queryByText(/not found/i)).not.toBeInTheDocument();
  });

  it('shows News > title in the breadcrumb with aria-current on the title', async () => {
    mockedGet.mockResolvedValueOnce(item);
    renderAt('/news/5', true);
    await screen.findByRole('heading', { level: 1, name: item.title });

    const nav = screen.getByRole('navigation', { name: /breadcrumb/i });
    expect(nav).toHaveAttribute('aria-label');
    expect(within(nav).getByRole('link', { name: 'News' })).toHaveAttribute('href', '/news');
    const current = await within(nav).findByText(item.title);
    expect(current.closest('[aria-current="page"]')).not.toBeNull();
  });

  it('does not use the news title in the breadcrumb when not found', async () => {
    mockedGet.mockRejectedValueOnce(makeApiError(404, 'NOT_FOUND'));
    renderAt('/news/999', true);
    await screen.findByRole('alert');
    const nav = screen.getByRole('navigation', { name: /breadcrumb/i });
    expect(within(nav).queryByText(item.title)).not.toBeInTheDocument();
  });
});
