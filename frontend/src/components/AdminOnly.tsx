import type { ReactNode } from 'react';
import { USER_ROLES } from '../auth/roles';
import { useCurrentUser } from '../auth/useCurrentUser';

/**
 * Renders its children only when the current user (from GET /api/me via
 * useCurrentUser) is a SUPER_ADMIN. Fails closed: renders nothing while
 * loading, on error, with no user, or with any other/unknown role.
 *
 * This only hides UI controls; the backend is-super-admin policy is the
 * real authorization boundary.
 */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { user, loading, error } = useCurrentUser();

  if (loading || error || !user) {
    return null;
  }

  if (user.role !== USER_ROLES.SUPER_ADMIN) {
    return null;
  }

  return <>{children}</>;
}
