import { describe, expect, it } from 'vitest';
import { getBreadcrumbTrail } from './breadcrumbRoutes';

describe('getBreadcrumbTrail', () => {
  it('returns Dashboard alone on the dashboard', () => {
    expect(getBreadcrumbTrail('/dashboard')).toEqual([{ label: 'Dashboard', to: '/dashboard' }]);
  });

  it.each([
    ['/proposals', 'My Proposals'],
    ['/fast-track', 'Fast Track'],
    ['/news', 'News'],
    ['/tools', 'Technology Tools'],
    ['/knowledge-base', 'Knowledge Base'],
  ])('returns Dashboard > page for %s', (path, label) => {
    expect(getBreadcrumbTrail(path)).toEqual([
      { label: 'Dashboard', to: '/dashboard' },
      { label, to: path },
    ]);
  });

  it('tolerates a trailing slash', () => {
    expect(getBreadcrumbTrail('/news/')).toEqual([
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'News', to: '/news' },
    ]);
  });

  it('uses the fallback label on news detail without a dynamic label', () => {
    expect(getBreadcrumbTrail('/news/42')).toEqual([
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'News', to: '/news' },
      { label: 'News item', to: '/news/42' },
    ]);
  });

  it('uses the fallback label when the dynamic label is blank', () => {
    const trail = getBreadcrumbTrail('/news/42', '   ');
    expect(trail[trail.length - 1]?.label).toBe('News item');
  });

  it('uses the dynamic label on news detail', () => {
    expect(getBreadcrumbTrail('/news/42', 'Campus update')).toEqual([
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'News', to: '/news' },
      { label: 'Campus update', to: '/news/42' },
    ]);
  });

  it('ignores a dynamic label on non-detail pages', () => {
    expect(getBreadcrumbTrail('/news', 'Stale title')).toEqual([
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'News', to: '/news' },
    ]);
  });

  it('returns an empty trail for unknown paths and the public home page', () => {
    expect(getBreadcrumbTrail('/does-not-exist')).toEqual([]);
    expect(getBreadcrumbTrail('/')).toEqual([]);
    expect(getBreadcrumbTrail('/news/1/extra')).toEqual([]);
  });
});
