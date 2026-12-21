# RAD backend

Stateless Sails.js (TypeScript, actions2) JSON API. Every route is declared in `config/routes.js`.

## Scripts
- `npm run build` - compile to `dist/`
- `npm start` - run `dist/app.js`
- `npm run lint`, `npm run typecheck`, `npm test`

## Environment variables
- `DATABASE_URL` - PostgreSQL connection string.
- `ENTRA_TENANT_ID` - Entra tenant ID.
- `ENTRA_API_CLIENT_ID` - API app registration client ID (token audience, OBO client).
- `ENTRA_API_CLIENT_SECRET` - API app client secret, used only for On-Behalf-Of. Backend only; never in frontend env, logs or responses. The app needs delegated Graph `User.Read`.

## On-Behalf-Of
`sails.helpers.acquireOboToken` exchanges the caller token for a downstream token and returns a typed result (`CONSENT_REQUIRED` or `UPSTREAM_ERROR` on failure). `GET /api/me/graph` returns Graph `/me` JSON; consent errors return 403, upstream errors 502.

## Roles
SUPER_ADMIN is assigned only by manual SQL: `UPDATE "user" SET role = 'SUPER_ADMIN' WHERE id = '<oid>';`
