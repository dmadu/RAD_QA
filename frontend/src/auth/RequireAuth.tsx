import type { ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './useAuth';

export interface RequireAuthProps {
  children?: ReactNode;
}

/**
 * Route guard. While MSAL is processing it renders a neutral pending state,
 * unauthenticated users are sent to '/' (replace), authenticated users see
 * the children or the nested route via <Outlet/>.
 */
export function RequireAuth({ children }: RequireAuthProps): JSX.Element {
  const { isAuthenticated, inProgress } = useAuth();

  if (inProgress) {
    return (
      <main aria-busy="true">
        <p>Loading…</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children !== undefined ? <>{children}</> : <Outlet />;
}

export default RequireAuth;
