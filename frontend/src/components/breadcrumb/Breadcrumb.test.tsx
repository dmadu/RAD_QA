import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Breadcrumb } from './Breadcrumb';
import { BreadcrumbProvider } from './BreadcrumbProvider';
import { useBreadcrumbLabel } from './useBreadcrumbLabel';
import styles from './Breadcrumb.module.css';

function Harness({ initialPath, children }: { initialPath: string; children?: ReactNode }) {
  return (
    <MemoryRouter initialEntries={[initialPath]}>
      <BreadcrumbProvider>
        <Breadcrumb />
        <Routes>
          <Route path="/dashboard" element={<h1>Dashboard page</h1>} />
          <Route path="/news" element={<h1>News page</h1>} />
          <Route path="/news/:id" element={<h1>News detail page</h1>} />
          <Route path="/tools" element={<h1>Tools page</h1>} />
          <Route path="/" element={<h1>Public home</h1>} />
        </Routes>
        {children}
      </BreadcrumbProvider>
    </MemoryRouter>
  );
}

function LabelSetter({ label }: { label: string | undefined }) {
  useBreadcrumbLabel(label);
  return null;
}

function getTrailLinks(): HTMLElement[] {
  const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
  return within(nav).getAllByRole('link');
}

describe('Breadcrumb', () => {
  it('renders a Breadcrumb nav landmark with an ordered list of links', () => {
    render(<Harness initialPath="/news/7" />);

    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    const list = within(nav).getByRole('list');
    expect(list.tagName).toBe('OL');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);

    const links = getTrailLinks();
    expect(links.map((link) => link.textContent)).toEqual(['Dashboard', 'News', 'News item']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/dashboard', '/news', '/news/7']);
  });

  it('marks only the last link with aria-current="page"', () => {
    render(<Harness initialPath="/news/7" />);

    const links = getTrailLinks();
    links.slice(0, -1).forEach((link) => {
      expect(link.hasAttribute('aria-current')).toBe(false);
    });
    expect(links[links.length - 1]?.getAttribute('aria-current')).toBe('page');
  });

  it('renders Dashboard alone on the dashboard as the current page', () => {
    render(<Harness initialPath="/dashboard" />);

    const links = getTrailLinks();
    expect(links).toHaveLength(1);
    expect(links[0]?.textContent).toBe('Dashboard');
    expect(links[0]?.getAttribute('aria-current')).toBe('page');
  });

  it('hides separators from assistive technology', () => {
    render(<Harness initialPath="/news/7" />);

    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    const separators = nav.querySelectorAll('[aria-hidden="true"]');
    expect(separators).toHaveLength(2);
    getTrailLinks().forEach((link) => {
      expect(link.textContent).not.toContain('/');
    });
  });

  it('navigates client-side to a parent page when a parent link is clicked', () => {
    render(<Harness initialPath="/news/7" />);
    expect(screen.getByRole('heading', { name: 'News detail page' })).toBeTruthy();

    const newsLink = getTrailLinks()[1];
    expect(newsLink).toBeDefined();
    fireEvent.click(newsLink as HTMLElement);

    expect(screen.getByRole('heading', { name: 'News page' })).toBeTruthy();
    const links = getTrailLinks();
    expect(links.map((link) => link.textContent)).toEqual(['Dashboard', 'News']);
    expect(links[1]?.getAttribute('aria-current')).toBe('page');

    fireEvent.click(links[0] as HTMLElement);
    expect(screen.getByRole('heading', { name: 'Dashboard page' })).toBeTruthy();
  });

  it('makes every link keyboard focusable with the focus-style class', () => {
    render(<Harness initialPath="/news/7" />);

    const links = getTrailLinks();
    expect(styles.link).toBeTruthy();
    links.forEach((link) => {
      expect(link.tabIndex).toBeGreaterThanOrEqual(0);
      link.focus();
      expect(document.activeElement).toBe(link);
      expect(link.classList.contains(styles.link)).toBe(true);
    });
  });

  it('renders nothing on the public home path', () => {
    render(<Harness initialPath="/" />);

    expect(screen.getByRole('heading', { name: 'Public home' })).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).toBeNull();
  });

  it('renders nothing for unknown paths', () => {
    render(<Harness initialPath="/unknown" />);
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).toBeNull();
  });
});

describe('useBreadcrumbLabel', () => {
  it('sets the last item text and reverts to the fallback on unmount', () => {
    const { rerender } = render(
      <Harness initialPath="/news/7">
        <LabelSetter label="Campus update" />
      </Harness>,
    );

    let links = getTrailLinks();
    expect(links[links.length - 1]?.textContent).toBe('Campus update');
    expect(links[links.length - 1]?.getAttribute('aria-current')).toBe('page');

    rerender(<Harness initialPath="/news/7" />);

    links = getTrailLinks();
    expect(links[links.length - 1]?.textContent).toBe('News item');
  });

  it('updates when the label changes', () => {
    const { rerender } = render(
      <Harness initialPath="/news/7">
        <LabelSetter label="First title" />
      </Harness>,
