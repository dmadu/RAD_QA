# Architecture

## Overview
RAD is a UTS staff web app built as a monorepo with three Docker Compose services: a React SPA served by nginx, a stateless Sails.js TypeScript JSON API, and PostgreSQL. The SPA signs users in with MSAL (Entra ID federated with UTS Okta) and calls /api with an Entra access token as a Bearer token. nginx proxies /api to the backend on the same origin, so CORS is not needed. The backend validates tokens with jose, provisions users, serves dashboard/news/tools/knowledge-base data, issues Direct Line tokens for the Copilot WebChat bubble, calls Graph via OBO and runs a daily RSS ingestion job.

## Technology Stack
- Node.js 20 LTS, TypeScript 5.x (strict) for backend and frontend
- Sails.js 1.5.x; actions2 only; hooks disabled in .sailsrc: session, grunt, views, sockets, pubsub, csrf, blueprints off
- PostgreSQL 16 (postgres:16-alpine) via Waterline + sails-postgresql 5.x
- jose 5.x: Entra JWT verification (createRemoteJWKSet, cached)
- @azure/msal-node 2.x: ConfidentialClientApplication for OBO
- rss-parser 3.x: RSS parsing for news ingestion
- node-cron 3.x: daily schedule inside a Sails hook
- Native fetch (Node 20) for Direct Line and Graph REST calls; no HTTP library
- React 18 + Vite 5 + react-router-dom 6
- @azure/msal-browser 3.x + @azure/msal-react 2.x: auth code + PKCE, loginRedirect, acquireTokenSilent
- botframework-webchat 4.18.x: chat UI with createDirectLine
- Plain CSS modules with design tokens in src/styles/tokens.css; no UI component library
- Backend tests: mocha 10 + supertest + node:assert; frontend unit tests: vitest + @testing-library/react
- Playwright + @axe-core/playwright: WCAG 2.2 AA audit and viewport checks (1280x720 to 1920x1080)
- ESLint (typescript-eslint, eslint-plugin-jsx-a11y on frontend), Prettier
- Docker, Docker Compose v2, nginx 1.27-alpine (frontend image), GitHub Actions CI

## Folder Structure
- backend/ - Sails app; tsc (allowJs) compiles to backend/dist/; started with node dist/app.js
- backend/api/controllers/<resource>/<verb>.ts - one actions2 action per file (e.g. news-sources/create.ts)
- backend/api/models/ - User.ts, NewsSource.ts, News.ts, Tools.ts, KnowledgeBase.ts
- backend/api/policies/ - is-authenticated.ts, is-super-admin.ts
- backend/api/helpers/ - Sails helpers (auth, OBO, Direct Line, audit, news ingestion)
- backend/api/responses/ - JSON error responses (badRequest, unauthorized, forbidden, notFound, serverError, badGateway)
- backend/api/hooks/news-cron/ - custom hook that schedules daily ingestion
- backend/api/lib/ - plain TS modules (roles.ts, errors.ts)
- backend/config/ - plain CommonJS .js: routes.js, policies.js, blueprints.js, datastores.js, models.js, custom.js, env/production.js
- backend/db/schema.sql - authoritative DDL, mounted into postgres /docker-entrypoint-initdb.d; every model change updates it
- backend/test/ - lifecycle.test.ts (lifts Sails on a test DB), integration/, unit/
- frontend/src/auth/ - MSAL config, AuthProvider, RequireAuth, useCurrentUser
- frontend/src/api/ - client.ts plus per-resource modules (news.ts, tools.ts, knowledgeBase.ts, newsSources.ts, me.ts, chat.ts, dashboard.ts)
- frontend/src/components/ - shared UI (layout, breadcrumb, forms, errors, AdminOnly)
- frontend/src/chat/ - ChatProvider, ChatBubble, ChatPanel, useDirectLine, chatHistory
- frontend/src/pages/ - HomePage, DashboardPage, ProposalsPage, FastTrackPage, news/NewsListPage, news/NewsDetailPage, ToolsPage, KnowledgeBasePage; admin management sections inline on News/Tools/KB pages
- frontend/e2e/ - Playwright a11y and viewport tests
- frontend/nginx.conf - SPA fallback; proxies /api to backend:1337
- docker-compose.yml, .env.example (root); backend/Dockerfile, frontend/Dockerfile (multi-stage)
- .github/workflows/ci.yml - lint, type-check, test, build, docker build, a11y stage

## Data Model
- Global (config/models.js): Sails createdAt/updatedAt disabled; attributes use the snake_case names from the requirements; timestamps are type 'ref' with columnType 'timestamptz'; migrate 'safe' (schema comes from db/schema.sql); tests use 'drop'
- User (table user): id string PK = Entra object ID (oid); name string; email string; role string isIn UserRole, default RAD_USER; conversation_id string nullable; has many NewsSource/Tools/KnowledgeBase via created_by/updated_by
- NewsSource (news_source): id auto-increment int; rss_feed string isURL, unique; created_by -> User; created_date; updated_by -> User; updated_date
- News (news): id auto-increment int; title string; description text; published_date timestamptz; created_date timestamptz; no source FK; de-duplicated by (title, published_date) unique index; rows kept indefinitely
- Tools (tools): id auto-increment int; name string; icon string (https image URL; alt text = name); link string isURL; created_by -> User; created_date; updated_by -> User; updated_date
- KnowledgeBase (knowledge_base): id auto-increment int; name string; is_chat boolean default false; rss_feed string isURL nullable; created_by -> User; created_date; updated_by -> User; updated_date
- SUPER_ADMIN is assigned only by manual SQL UPDATE (documented in backend README); there is no role-management UI or endpoint

## API Conventions
- Base path /api; plural kebab-case resources; every route listed in config/routes.js as 'VERB /api/...': '<resource>/<verb>'; blueprints rest/shortcuts/actions false
- Routes: GET /api/health (public); GET /api/me (upsert + return user); PUT /api/me/conversation {conversationId}; GET /api/me/graph (OBO Graph /me); GET /api/dashboard {user, news (latest 10), tools}; POST /api/chat/token; POST /api/chat/token/refresh {token}
- Routes: GET /api/news, GET /api/news/:id; GET|POST /api/news-sources, PATCH|DELETE /api/news-sources/:id; GET|POST /api/tools, PATCH|DELETE /api/tools/:id; GET|POST /api/knowledge-base, PATCH|DELETE /api/knowledge-base/:id
- JSON request/response bodies; response fields use model attribute names (snake_case); lists return a bare array ordered as specified (news by published_date DESC); no pagination
- Status codes: GET/PATCH/PUT 200, POST create 201 with the object, DELETE 204, unknown id 404
- Error body always {"error":{"code":"VALIDATION_ERROR|UNAUTHENTICATED|FORBIDDEN|NOT_FOUND|UPSTREAM_ERROR|CONSENT_REQUIRED|SERVER_ERROR","message":string,"details"?:object}}; produced only through api/responses/*
- Auth: 'Authorization: Bearer <Entra v2 access token>' with scope api://<ENTRA_API_CLIENT_ID>/access_as_user; is-authenticated applies to '*' except health/check; is-super-admin is added to every create/update/destroy action of news-sources, tools and knowledge-base
- Audit fields and id in request bodies are ignored; actions declare inputs with Waterline-style validation (isURL, required, maxLength 255 for names) and return 400 on failure

## Coding Standards
- Files kebab-case on the backend (actions, helpers, policies); models PascalCase; React components PascalCase .tsx; hooks useX.ts; constants UPPER_SNAKE
- Actions are thin: validate inputs, call models/helpers, return exits; exits map to responseType badRequest/unauthorized/forbidden/notFound/badGateway; no try/catch that swallows errors; unexpected errors go to serverError
- No `any`; strict TS; backend config/*.js is checked via checkJs
- Logging via sails.log (info for job summaries, warn for per-feed failures, error for 5xx); never log tokens, secrets or Authorization headers
- Config comes only from env through config/custom.js (sails.config.custom.*); frontend reads only import.meta.env.VITE_* via src/config.ts; no secrets in images or the browser bundle
- Every new endpoint gets supertest integration tests for 401 and 403 where applicable; tests sign JWTs with a local jose key set injected through sails.config.custom.entra.jwks; the blueprint-404 test covers each model
