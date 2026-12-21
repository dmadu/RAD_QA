# RAD backend

Stateless Sails.js (TypeScript, actions2) JSON API backed by PostgreSQL via
Waterline. Requests are authenticated with Microsoft Entra ID access tokens
(`Authorization: Bearer <token>`), validated with `jose`. Blueprints are
disabled and every route is declared explicitly in `config/routes.js`.

See `../docs/ARCHITECTURE.md` for the full architecture, conventions and
coding standards.

## Scripts

- `npm run lint` - ESLint
- `npm run typecheck` - TypeScript type-check (includes `config/*.js` via checkJs)
- `npm test` - mocha suite (lifts Sails against the test database)
- `npm run build` - compile to `dist/`
- `npm start` - `node dist/app.js`

## Authorization

- `is-authenticated` applies to every action except `health/check`. It
  validates the Bearer token and sets `req.identity` (including `oid`).
- `is-super-admin` runs after `is-authenticated` on management actions
  (create/update/destroy of news-sources, tools and knowledge-base). It loads
  the `User` row whose `id` equals `req.identity.oid` and allows the request
  only when the stored `role` is `SUPER_ADMIN`; otherwise it responds
  `403 {"error":{"code":"FORBIDDEN","message":"..."}}`. On success the row is
  available as `req.currentUser`.
- The role is read only from the database. Roles sent in the request body,
  query, headers or token claims are ignored.
- The policy mapping pattern is documented in `config/policies.js`.

## Granting SUPER_ADMIN

There is no role-management endpoint or UI. `SUPER_ADMIN` is granted only by a
manual SQL `UPDATE` on the `"user"` table.

### 1. Make sure the user row exists

The user must first sign in to the web app (or call `GET /api/me` with a valid
token). That request provisions the row with the default role `RAD_USER`. The
policy never creates users, so an unprovisioned user simply gets `403`.

### 2. Find the user's oid

The `id` column is the user's Entra object ID (`oid`). Find it either:

- in the Entra admin portal: **Microsoft Entra ID > Users > (user) > Object ID**, or
- from the `id` field returned by `GET /api/me` for that user, or
- by email in the database:

  ```sh
  docker compose exec postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
    -c "SELECT id, name, email, role FROM \"user\" WHERE email = 'someone@uts.edu.au';"
  ```

### 3. Grant the role

`user` is a reserved word in PostgreSQL and must be double-quoted.

```sql
UPDATE "user" SET role = 'SUPER_ADMIN' WHERE id = '<entra-oid>';
```

Run it through Docker Compose against the `postgres` service (from the
repository root, using the values from your `.env`):

```sh
docker compose exec postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -c "UPDATE \"user\" SET role = 'SUPER_ADMIN' WHERE id = '<entra-oid>';"
```

Check that exactly one row was updated (`UPDATE 1`). `UPDATE 0` means the oid
is wrong or the user has not signed in yet.

### 4. Revoke the role

Set the role back to `RAD_USER`:

```sh
docker compose exec postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -c "UPDATE \"user\" SET role = 'RAD_USER' WHERE id = '<entra-oid>';"
```

### When changes take effect

Role changes take effect on the user's next request. `is-super-admin` reads
the role from the database on every request; nothing is cached in tokens or
sessions, so no sign-out or restart is needed.

> Never paste access tokens, Authorization headers or secrets into tickets,
> logs or shell history when performing these steps.
