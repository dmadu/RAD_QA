import sailsLib from 'sails';
import type { Express } from 'express';
import {
  getTestJwks,
  TEST_API_CLIENT_ID,
  TEST_AUDIENCE,
  TEST_ISSUER,
  TEST_TENANT_ID
} from './entra-jwt';

interface TestReq {
  identity?: { oid: string; name: string; email: string };
}
interface TestRes {
  json: (body: unknown) => unknown;
}

interface SailsLike {
  lift: (config: Record<string, unknown>, cb: (err?: Error) => void) => void;
  lower: (cb: (err?: Error) => void) => void;
  registerAction: (action: (req: TestReq, res: TestRes) => unknown, identity: string) => void;
  hooks: { http: { app: Express } };
}

const app = sailsLib as unknown as SailsLike;

/** Test-only protected action; registered only during the test lift. */
export const TEST_PROTECTED_ROUTE = '/api/test/protected';

const testRoutesHook = (): { initialize: (cb: () => void) => void } => ({
  initialize(cb: () => void): void {
    app.registerAction((req: TestReq, res: TestRes) => res.json({ identity: req.identity }), 'test/protected');
    cb();
  }
});

export async function liftTestApp(): Promise<void> {
  const jwks = await getTestJwks();
  await new Promise<void>((resolve, reject) => {
    app.lift(
      {
        environment: 'test',
        port: Number(process.env.TEST_PORT || 1338),
        log: { level: 'warn' },
        hooks: { 'test-routes': testRoutesHook },
        datastores: {
          default: {
            adapter: 'sails-postgresql',
            url: process.env.TEST_DATABASE_URL || process.env.DATABASE_URL
          }
        },
        models: { migrate: 'drop' },
        routes: { [`GET ${TEST_PROTECTED_ROUTE}`]: { action: 'test/protected' } },
        custom: {
          entra: {
            tenantId: TEST_TENANT_ID,
            apiClientId: TEST_API_CLIENT_ID,
            issuer: TEST_ISSUER,
            audience: TEST_AUDIENCE,
            requiredScope: 'access_as_user',
            jwks
          }
        }
      },
      (err?: Error) => (err ? reject(err) : resolve())
    );
  });
}

export async function lowerTestApp(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    app.lower((err?: Error) => (err ? reject(err) : resolve()));
  });
}

export function getHttpApp(): Express {
  return app.hooks.http.app;
}
