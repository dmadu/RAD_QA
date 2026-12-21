import { matchPath } from 'react-router-dom';
import { NEWS_DETAIL_FALLBACK_LABEL, PAGE_LABELS, ROUTE_PATHS } from '../../routes';

export interface BreadcrumbItem {
  label: string;
  to: string;
}

interface BreadcrumbRoute {
  /** react-router path pattern, e.g. /news/:id */
  pattern: string;
  /** Ancestor items, from root (Dashboard) downwards. */
  parents: readonly BreadcrumbItem[];
  /** Static label for the current page (fallback for dynamic routes). */
  label: string;
  /** Whether a detail page may replace the label with a dynamic one. */
  acceptsDynamicLabel: boolean;
}

const DASHBOARD_ITEM: BreadcrumbItem = {
  label: PAGE_LABELS.dashboard,
  to: ROUTE_PATHS.dashboard,
};

const NEWS_ITEM: BreadcrumbItem = {
  label: PAGE_LABELS.news,
  to: ROUTE_PATHS.news,
};

const BREADCRUMB_ROUTES: readonly BreadcrumbRoute[] = [
  {
    pattern: ROUTE_PATHS.dashboard,
    parents: [],
    label: PAGE_LABELS.dashboard,
    acceptsDynamicLabel: false,
  },
  {
    pattern: ROUTE_PATHS.proposals,
    parents: [DASHBOARD_ITEM],
    label: PAGE_LABELS.proposals,
    acceptsDynamicLabel: false,
  },
  {
    pattern: ROUTE_PATHS.fastTrack,
    parents: [DASHBOARD_ITEM],
    label: PAGE_LABELS.fastTrack,
    acceptsDynamicLabel: false,
  },
  {
    pattern: ROUTE_PATHS.news,
    parents: [DASHBOARD_ITEM],
    label: PAGE_LABELS.news,
    acceptsDynamicLabel: false,
  },
  {
    pattern: ROUTE_PATHS.newsDetail,
    parents: [DASHBOARD_ITEM, NEWS_ITEM],
    label: NEWS_DETAIL_FALLBACK_LABEL,
    acceptsDynamicLabel: true,
  },
  {
    pattern: ROUTE_PATHS.tools,
    parents: [DASHBOARD_ITEM],
    label: PAGE_LABELS.tools,
    acceptsDynamicLabel: false,
  },
  {
    pattern: ROUTE_PATHS.knowledgeBase,
    parents: [DASHBOARD_ITEM],
    label: PAGE_LABELS.knowledgeBase,
    acceptsDynamicLabel: false,
  },
];

/**
 * Resolve the breadcrumb trail for a pathname.
 *
 * Returns items ordered from root (Dashboard) to the current page, or an
 * empty array when the path is not an authenticated page (e.g. the public
 * home page or an unknown path).
 */
export function getBreadcrumbTrail(pathname: string, dynamicLabel?: string): BreadcrumbItem[] {
  for (const route of BREADCRUMB_ROUTES) {
    const match = matchPath({ path: route.pattern, end: true }, pathname);
    if (!match) {
      continue;
    }

    const trimmed = dynamicLabel?.trim();
    const label = route.acceptsDynamicLabel && trimmed ? trimmed : route.label;
    const to = route.acceptsDynamicLabel ? match.pathname : route.pattern;

    return [...route.parents.map((item) => ({ ...item })), { label, to }];
  }

  return [];
}
