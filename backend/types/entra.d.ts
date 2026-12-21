/**
 * Identity attached to the request by the is-authenticated policy.
 */
export interface EntraIdentity {
  oid: string;
  name: string;
  email: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      identity?: EntraIdentity;
    }
  }
}
