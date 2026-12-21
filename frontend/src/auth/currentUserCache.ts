import { getMe, type Me } from '../api/me';

const cache = new Map<string, Promise<Me>>();

/** Loads /api/me once per account oid; shared by all consumers. */
export function loadCurrentUser(oid: string): Promise<Me> {
  let pending = cache.get(oid);
  if (!pending) {
    pending = getMe().catch((err: unknown) => {
      cache.delete(oid);
      throw err;
    });
    cache.set(oid, pending);
  }
  return pending;
}

export function clearCurrentUserCache(): void {
  cache.clear();
}
