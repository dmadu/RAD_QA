/**
 * Root-level mocha hooks: lift Sails once against the test PostgreSQL
 * database (models.migrate 'drop') and lower it once after all specs.
 */
import { createRequire } from 'node:module';
import { getTestJwks } from './support/entra-jwt';
import { setSailsApp, type SailsTestApp } from './support/sails-app';

const requireFromHere = createRequire(__filename);
const sailsInstance = requireFromHere('sails') as SailsTestApp;

function resolveTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'Set TEST_DATABASE_URL (or DATABASE_URL) to a disposable PostgreSQL database; tests run with migrate "drop".',
    );
  }
  return url;
}

before(async function () {
  this.timeout(120000);

  const url = resolveTestDatabaseUrl();
  const jwks = await getTestJwks();

  await new Promise<void>((resolve, reject) => {
    sailsInstance.lift(
      {
        port: Number(process.env.TEST_PORT ?? 1338),
        log: { level: process.env.SAILS_TEST_LOG_LEVEL ?? 'error' },
        hooks: { 'news-cron': false },
        datastores: { default: { url } },
        models: { migrate: 'drop' },
        custom: { entra: { jwks } },
      },
      (err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      },
    );
  });

  setSailsApp(sailsInstance);
});

after(async function () {
  this.timeout(30000);
  setSailsApp(undefined);
  await new Promise<void>((resolve, reject) => {
    sailsInstance.lower((err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
  });
});
