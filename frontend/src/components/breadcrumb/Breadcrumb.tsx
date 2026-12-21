import { useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BreadcrumbContext } from './BreadcrumbContext';
import { getBreadcrumbTrail } from './breadcrumbRoutes';
import styles from './Breadcrumb.module.css';

/**
 * Accessible breadcrumb trail derived from the current location.
 *
 * Renders a nav landmark labelled "Breadcrumb" with an ordered list of
 * router links. The last item is the current page (aria-current="page").
 * Separators are decorative and hidden from assistive technology.
 */
export function Breadcrumb() {
  const { pathname } = useLocation();
  const dynamicLabel = useContext(BreadcrumbContext)?.label;
  const trail = getBreadcrumbTrail(pathname, dynamicLabel);

  if (trail.length === 0) {
    return null;
  }

  const lastIndex = trail.length - 1;

  return (
    <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
      <ol className={styles.list}>
        {trail.map((item, index) => {
          const isCurrent = index === lastIndex;
          return (
            <li key={`${index}-${item.to}`} className={styles.item}>
              {index > 0 && (
                <span className={styles.separator} aria-hidden="true">
                  /
                </span>
              )}
              <Link
                to={item.to}
                className={isCurrent ? `${styles.link} ${styles.current}` : styles.link}
                aria-current={isCurrent ? 'page' : undefined}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
