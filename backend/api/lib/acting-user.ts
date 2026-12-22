/**
 * Resolve the acting user's id (User.id = Entra oid) from the identity that
 * the is-authenticated / is-super-admin policies attach to the request.
 *
 * The id is NEVER read from the request body, query or params.
 */

const IDENTITY_LOCATIONS: ReadonlyArray<readonly [string, string]> = [
  ['identity', 'oid'],
  ['identity', 'id'],
  ['currentUser', 'id'],
  ['me', 'id'],
  ['user', 'id'],
  ['user', 'oid'],
  ['auth', 'oid'],
  ['claims', 'oid'],
];

function readProp(source: unknown, key: string): unknown {
  if (typeof source !== 'object' || source === null) {
    return undefined;
  }
  return (source as Record<string, unknown>)[key];
}

export function getActingUserId(req: unknown): string {
  for (const [container, field] of IDENTITY_LOCATIONS) {
    const value = readProp(readProp(req, container), field);
    if (typeof value === 'string' && value.length > 0) {
      return value;
    }
  }
  // Unexpected: policies guarantee an identity. Let it surface as serverError.
  throw new Error('Acting user identity is not available on the request');
}
