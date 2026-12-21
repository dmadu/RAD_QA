# RAD

RAD is a UTS staff web application built as a monorepo:

- **frontend/** - React 18 + Vite SPA, served by nginx in production. Users sign in with Microsoft Entra ID (federated with UTS Okta) via MSAL and call `/api` with a Bearer access token. A Copilot chat bubble is embedded in every page.
- **backend/** - Stateless Sails.js (TypeScript, actions2) JSON API. Validates Entra tokens with `jose`, calls Graph On-Behalf-Of the user with `@azure/msal-node`, and issues Direct Line tokens for the chat bubble. Blueprints are disabled; every route is declared in `backend/config/routes.js`.
- **PostgreSQL 16** - accessed through Waterline (`sails-postgresql`). The authoritative schema is `backend/db/schema.sql`.

See `docs/ARCHITECTURE.md` for the full architecture.

## Repository layout

```
backend/              Sails API (compiled to backend/dist, started with node dist/app.js)
  db/schema.sql       Authoritative DDL (mounted into Postgres on first start)
  Dockerfile          Multi-stage Node 20 image (non-root, production deps only)
frontend/             React SPA
  nginx.conf          SPA fallback + /api proxy to backend:1337
  Dockerfile          Multi-stage: Vite build -> nginx:1.27-alpine
docker-compose.yml    postgres + backend + frontend
.env.example          All runtime variables with placeholders
docs/                 Architecture and design documents
```

## Running with Docker

### Prerequisites

- Docker Engine (or Docker Desktop) with **Docker Compose v2** (`docker compose version` should work).
- Port 80 free on the host (or set `FRONTEND_PORT` in `.env`).

### Start the stack

1. Copy the example environment file and fill in real values:

   ```bash
   cp .env.example .env
   ```

   - `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` - database credentials.
   - `DATABASE_URL` - must use the compose service name `postgres` as host and match the three values above, e.g. `postgres://rad:secret@postgres:5432/rad`.
   - `ENTRA_TENANT_ID`, `ENTRA_API_CLIENT_ID`, `ENTRA_API_CLIENT_SECRET` - Entra ID API app registration.
   - `DIRECT_LINE_SECRET` - Copilot / Bot Framework Direct Line secret.
   - `VITE_*` - public SPA settings (tenant, SPA client ID, API scope, redirect URI). These are baked into the browser bundle at build time, so rebuild the frontend after changing them.

   `.env` is never committed and is never copied into any image; secrets are supplied to containers only at runtime.

2. Build and start everything:

   ```bash
   docker compose up --build
   ```

   Compose starts PostgreSQL first, waits for its `pg_isready` healthcheck, then starts the backend and the nginx frontend. The backend restarts automatically (`restart: unless-stopped`) if it fails.

3. Open **http://localhost** in a browser.

   Quick checks:

   ```bash
   curl -i http://localhost/api/health   # 200 via the nginx proxy
   curl -i http://localhost/api/user     # JSON 404 (blueprints are off)
   curl -i http://localhost/news         # index.html (SPA deep link)
   ```

Only the frontend publishes a host port. PostgreSQL and the backend are reachable only on the internal compose network. To inspect the database:

```bash
docker compose exec postgres sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\dt"'
```

### Data persistence and reset

- Database files live in the named volume `rad-pgdata`, so data survives `docker compose down`, `docker compose restart` and container rebuilds.
- `backend/db/schema.sql` is mounted into `/docker-entrypoint-initdb.d` and **only runs when the volume is initialised for the first time**. Changes to `schema.sql` are not applied to an existing volume.
- To wipe all data and re-apply `schema.sql` from scratch:

  ```bash
  docker compose down -v
  docker compose up --build
  ```

### Stopping

```bash
docker compose down        # stop and remove containers, keep data
docker compose down -v     # also delete the Postgres volume (data reset)
```

## Local development (without Docker)

Run the existing npm scripts in each package (see `backend/package.json` and `frontend/package.json`):

```bash
cd backend && npm ci && npm run build && npm test
cd frontend && npm ci && npm run build && npm test
```

The backend reads its configuration from environment variables (see `backend/config/custom.js` and `backend/config/datastores.js`); the frontend reads `VITE_*` variables through `frontend/src/config.ts` (see `frontend/.env.example`).
