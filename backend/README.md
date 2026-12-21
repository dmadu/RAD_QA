# RAD backend

Stateless Sails.js 1.5 JSON API in strict TypeScript. Node 20.

## Setup

1. Install Node 20.
2. Run `npm install` in `backend/`.
3. Optional env vars: `PORT` (default 1337) and `DATABASE_URL` (placeholder for now).
4. Run `npm run build`, then `npm start`.
5. Check `curl localhost:1337/api/health`. It returns `{"status":"ok"}`.

## Scripts

- `npm run build` - cleans `dist/`, compiles TS and config JS with `tsc`, copies `.sailsrc` into `dist/`.
- `npm start` - runs `node dist/app.js`. Sails lifts from `dist/`.
- `npm run lint` - ESLint with typescript-eslint and Prettier compatibility.
- `npm run type-check` - `tsc --noEmit`, including `config/*.js` via checkJs.
- `npm test` - mocha with ts-node. Lifts Sails on port 1338.
- `npm run format` - Prettier.

## Layout

- `app.ts` - entry point.
- `api/controllers`, `api/models`, `api/policies`, `api/helpers`, `api/responses`, `api/hooks`, `api/lib` - Sails MVC folders.
- `config/` - plain CommonJS config, type-checked.
- `types/` - minimal Sails type declarations.
- `test/` - mocha tests; `lifecycle.test.ts` holds root hooks.

## Configuration

Only `config/custom.js` reads `process.env`. Everything else uses `sails.config.custom`. Never log secrets or env values.

The API is stateless. `.sailsrc` disables the session, grunt, views, sockets, pubsub and csrf hooks.

## actions2 convention

- One action per file at `api/controllers/<resource>/<verb>.ts`.
- File names are kebab-case.
- Each action declares `friendlyName`, `description`, explicit `inputs`, `exits` and `fn`.
- Export the definition with `export =` so the compiled module exports it directly.
- Keep actions thin: validate inputs, call models or helpers, return an exit.
- Declare every route in `config/routes.js` as `'VERB /api/...': '<resource>/<verb>'`.
- No `any`. Strict TypeScript everywhere.
