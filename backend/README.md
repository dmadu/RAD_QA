# RAD backend

Stateless Sails.js 1.5 TypeScript JSON API. Built with tsc to dist/ and started with node dist/app.js.

## Scripts

- npm run build: compile to dist/ and copy assets
- npm start: run dist/app.js
- npm run lint / npm run typecheck (includes checkJs on config/)
- npm test: mocha suite (needs PostgreSQL)

## Environment

All config is read from env in config/custom.js only.

| Variable | Purpose |
| --- | --- |
| NODE_ENV | development, production or test. test sets migrate 'drop'. |
| DATABASE_URL | PostgreSQL 16 connection URL (postgres://user:password@host:5432/db). Never commit or log it. |

## Database

- Waterline with sails-postgresql 5.x, default datastore.
- db/schema.sql is the authoritative, idempotent DDL. Update it with every model change.
- Outside tests, models use migrate 'safe'; Sails never alters tables.
- Apply the schema manually: psql "$DATABASE_URL" -f db/schema.sql (safe to rerun).
- Tests lift Sails with migrate 'drop'. Point DATABASE_URL at a disposable test database.

## Assigning SUPER_ADMIN

There is no role UI or endpoint. Users get RAD_USER on first sign-in. Promote one manually:

    UPDATE "user" SET role = 'SUPER_ADMIN' WHERE id = '<entra-object-id>';

Demote with role = 'RAD_USER'. The "user" table name must be quoted.
