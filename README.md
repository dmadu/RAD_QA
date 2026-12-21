# RAD

UTS staff web app. Monorepo with a React SPA, a Sails.js TypeScript API and PostgreSQL.

## Layout

- `backend/` - Sails.js 1.5 TypeScript (strict) JSON API. See [backend/README.md](backend/README.md).
- `frontend/` - React 18 + Vite SPA served by nginx (added in a later task).
- `docs/` - project documentation.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Build plan](docs/BUILD_PLAN.md)
- [Backend guide](backend/README.md)

## Formatting

One Prettier config (`.prettierrc.json`, `.prettierignore`) applies to the whole monorepo.
