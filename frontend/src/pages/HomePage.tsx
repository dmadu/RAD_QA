import { useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import styles from './HomePage.module.css';

export const DASHBOARD_PATH = '/dashboard';

/**
 * Public landing page.
 * - Pending: neutral busy state, no Login button and no redirect.
 * - Authenticated: redirect to /dashboard (replace).
 * - Otherwise: Login button and an adjacent role="alert" region with the
 *   user-facing auth error message supplied by the auth layer.
 */
export function HomePage(): JSX.Element {
  const { isAuthenticated, inProgress, login, error } = useAuth();

  const handleLogin = useCallback((): void => {
    void login();
  }, [login]);

  if (inProgress) {
    return (
      <main className={styles.page} aria-busy="true">
        <p className={styles.pending}>Loading…</p>
      </main>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={DASHBOARD_PATH} replace />;
  }

  const errorMessage = error ? error.message : '';

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>RAD</h1>
        <p className={styles.intro}>Sign in with your UTS staff account to continue.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.loginButton} onClick={handleLogin}>
            Login
          </button>
          <div role="alert" className={errorMessage ? styles.alert : styles.alertEmpty}>
            {errorMessage}
          </div>
        </div>
      </div>
    </main>
  );
}

export default HomePage;
