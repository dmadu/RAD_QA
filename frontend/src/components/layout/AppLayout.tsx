import { NavLink, Outlet } from 'react-router-dom';
import { ChatProvider } from '../../chat/ChatProvider';
import { ChatBubble } from '../../chat/ChatBubble';
import styles from './AppLayout.module.css';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/proposals', label: 'Proposals' },
  { to: '/fast-track', label: 'Fast Track' },
  { to: '/news', label: 'News' },
  { to: '/tools', label: 'Tools' },
  { to: '/knowledge-base', label: 'Knowledge base' },
];

export function AppLayout(): JSX.Element {
  return (
    <div className={styles.layout}>
      <a href="#main-content" className={styles.skipLink}>
        Skip to main content
      </a>
      <header className={styles.header}>
        <span className={styles.brand}>RAD</span>
        <nav aria-label="Main">
          <ul className={styles.navList}>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} className={styles.navLink}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      <div data-testid="chat-slot">
        <ChatProvider>
          <ChatBubble />
        </ChatProvider>
      </div>
    </div>
  );
}

export default AppLayout;
