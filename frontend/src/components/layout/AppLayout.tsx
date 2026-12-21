import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { useCurrentUser } from '../../auth/useCurrentUser';
import styles from './AppLayout.module.css';

export const MAIN_CONTENT_ID = 'main-content';

export interface NavItem {
  readonly to: string;
  readonly label: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/proposals', label: 'My Proposals' },
  { to: '/fast-track', label: 'Fast Track' },
  { to: '/news', label: 'News' },
  { to: '/tools', label: 'Technology Tools' },
  { to: '/knowledge-base', label: 'Knowledge Base' },
];

function navLinkClassName({ isActive }: { isActive: boolean }): string {
  return isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink;
}

export function AppLayout(): JSX.Element {
  const { logout } = useAuth();
  const { user } = useCurrentUser();
  const userName: string | undefined =
    user && typeof user.name === 'string' && user.name.trim().length > 0
      ? user.name
      : undefined;

  const handleSignOut = (): void => {
    void Promise.resolve(logout());
  };

  return (
    <div className={styles.layout}>
      <a className={styles.skipLink} href={`#${MAIN_CONTENT_ID}`}>
        Skip to main content
      </a>
      <header className={styles.header}>
        <span className={styles.brand}>RAD</span>
        <div className={styles.userArea}>
          {userName !== undefined ? (
            <span className={styles.userName} data-testid="current-user-name">
              {userName}
            </span>
          ) : null}
          <button type="button" className={styles.signOut} onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </header>
      <nav className={styles.nav} aria-label="Primary">
        <ul className={styles.navList}>
          {NAV_ITEMS.map((item) => (
            <li key={item.to} className={styles.navItem}>
              <NavLink to={item.to} className={navLinkClassName}>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <main id={MAIN_CONTENT_ID} className={styles.main} tabIndex={-1}>
        <div className={styles.breadcrumbSlot} data-slot="breadcrumb" />
        <Outlet />
      </main>
      <footer className={styles.footer}>
        <p className={styles.footerText}>University of Technology Sydney</p>
      </footer>
      <div className={styles.chatSlot} data-slot="chat" />
    </div>
  );
}

export default AppLayout;
