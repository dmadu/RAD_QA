# Build Plan

## Phase 1: Foundation: scaffold, database, containers and CI

Goal: A developer can clone the repo and run 'docker compose up' to start the React SPA (nginx), the Sails TypeScript API and PostgreSQL. GET /api/health returns 200 through nginx. Blueprint URLs return 404. CI lints, type-checks, tests and builds both images.

- **1.1 Scaffold monorepo and Sails.js TypeScript backend with health action** (stories: S46 1. Scaffold Sails.js TypeScript backend with MVC structure and actions2 controllers)
  Create the monorepo root:
- .gitignore
- Prettier config
- root README

Create the backend/ Sails 1.5.x app in TypeScript strict mode:
- tsconfig with allowJs and checkJs, compiling to backend/dist/
- npm scripts: build, start (node dist/app.js), lint, type-check, test
- ESLint with typescript-eslint

In .sailsrc, disable the session, grunt, views, sockets, pubsub and csrf hooks.

Create the MVC folders:
- api/controllers
- api/models
- api/policies
- api/helpers
- api/responses
- api/hooks
- api/lib
- config/

Add backend/api/controllers/health/check.ts as an actions2 action (inputs, exits, fn) that returns 200 JSON such as {status:'ok'}.

Add config/custom.js as the only place that reads env (port, database URL placeholder).

Write a backend README that documents the actions2 convention: one action per file, explicit inputs/exits/fn, and kebab-case files.
- **1.2 Disable blueprints, explicit routes and standard JSON error responses** (stories: S47 2. Disable Sails blueprints and enforce explicit routes in config/routes.js)
  Configure config/blueprints.js with rest, shortcuts and actions all false.

Create config/routes.js with 'GET /api/health': 'health/check' as the only route for now. Every later route is added here explicitly.

Add api/lib/errors.ts with the error code constants:
- VALIDATION_ERROR
- UNAUTHENTICATED
- FORBIDDEN
- NOT_FOUND
- UPSTREAM_ERROR
- CONSENT_REQUIRED
- SERVER_ERROR

Add these custom responses in api/responses/:
- badRequest
- unauthorized
- forbidden
- notFound
- serverError
- badGateway

Each response emits {error:{code,message,details?}} with the matching status code. serverError logs via sails.log.error without logging tokens or headers.

Make unknown routes return the notFound JSON body.
- **1.3 PostgreSQL datastore, models config, schema.sql and Waterline models** (stories: S48 3. Configure PostgreSQL datastore with the Waterline ORM, S56 5. User model with constant role enum)
  Configure config/datastores.js to use the sails-postgresql 5.x adapter, with the URL taken from env via config/custom.js.

Configure config/models.js:
- createdAt/updatedAt disabled
- migrate 'safe'
- 'drop' when running under test

Add api/lib/roles.ts with the constant UserRole enum, containing exactly SUPER_ADMIN and RAD_USER.

Create these models in backend/api/models with the snake_case attributes from the architecture data model:
- User.ts: id string PK = Entra oid; name; email; role with isIn UserRole and default RAD_USER; conversation_id nullable
- NewsSource.ts: rss_feed isURL and unique; created_by/updated_by -> User; created_date/updated_date timestamptz ref
- News.ts: title, description, published_date, created_date
- Tools.ts: name, icon, link isURL, audit fields
- KnowledgeBase.ts: name, is_chat default false, rss_feed nullable isURL, audit fields

Write the authoritative DDL in backend/db/schema.sql, including the unique (title, published_date) index on news.
- **1.4 Backend test harness, blueprint-404 and model tests** (stories: S47 2. Disable Sails blueprints and enforce explicit routes in config/routes.js, S48 3. Configure PostgreSQL datastore with the Waterline ORM, S56 5. User model with constant role enum)
  Add backend/test/lifecycle.test.ts. It lifts Sails against a test PostgreSQL database with migrate 'drop' and lowers Sails after the run.

Add a test utility that:
- generates a local jose key set
- exposes a function to sign Entra-like JWTs, for later injection via sails.config.custom.entra.jwks

Add these tests using mocha, supertest and node:assert:
- integration test that GET /api/health returns 200 JSON
- integration test that blueprint-style URLs return 404 for every model (user, newssource, news, tools, knowledgebase), covering GET /<model>, /<model>/create and /<model>/find/1
- unit test for a Waterline create-and-retrieve round trip
- unit test that User role defaults to RAD_USER
- unit test that an invalid role fails isIn validation
- **1.5 Scaffold React + Vite frontend with routing and API client** (stories: S49 4. Scaffold React frontend application with API client)
  Create frontend/ with React 18, Vite 5, TypeScript strict and react-router-dom 6, with placeholder routes ready for later pages.

Add src/config.ts as the only reader of import.meta.env.VITE_* values, including VITE_API_BASE_URL with default '/api'.

Add src/api/client.ts as a shared fetch wrapper. It:
- builds URLs from the configured base
- parses JSON
- maps the {error:{code,message}} body into a typed ApiError
- accepts an optional token provider to attach 'Authorization: Bearer <token>'

Add src/api/health.ts, used by a placeholder page that fetches /api/health.

Add src/styles/tokens.css with design tokens (AA-contrast colours, spacing, focus ring).

Tooling:
- ESLint with typescript-eslint and eslint-plugin-jsx-a11y
- Prettier
- vitest + @testing-library/react with one test for the API client
- npm scripts: dev, build, lint, type-check, test
- **1.6 Dockerfiles, nginx config and docker-compose with Postgres volume** (stories: S50 5. Containerise frontend, backend and PostgreSQL with Docker Compose)
  Add backend/Dockerfile as a multi-stage Node 20 build. It runs tsc and then `node dist/app.js`.

Add frontend/Dockerfile as a multi-stage build: Vite build, then nginx 1.27-alpine. VITE_* values are supplied as build args and contain no secrets.

Add frontend/nginx.conf with:
- SPA fallback to index.html
- proxy of /api to backend:1337

Add the root docker-compose.yml with three services:
- postgres:16-alpine with a healthcheck, a named volume, and backend/db/schema.sql mounted into /docker-entrypoint-initdb.d
- backend, depending on postgres being service_healthy, with a restart policy
- frontend, exposing port 80

Add a root .env.example listing every variable: DB credentials/URL, Entra tenant/client IDs/secret, Direct Line secret and VITE_* values.

Document the startup steps in the root README.
- **1.7 GitHub Actions CI pipeline** (stories: S51 6. Set up CI pipeline for build, lint, tests and Docker images)
  Create .github/workflows/ci.yml, triggered on push and pull_request.

Backend job:
- uses a postgres service container for tests
- runs npm ci, lint, type-check, test and build

Frontend job:
- runs npm ci, lint, type-check, vitest and build

Docker job:
- builds the backend and frontend images

A11y stage:
- runs after the builds
- placeholder job for the Playwright/axe audit added later

The pipeline fails on any error.

Done when:
- npm run build, lint and test pass in backend/ and frontend/ with TypeScript strict mode and no `any`
- docker compose up on a clean machine with values from .env.example starts frontend, backend and postgres; the backend waits for the postgres healthcheck
- curl http://localhost/api/health returns HTTP 200 JSON through the nginx proxy
- PostgreSQL data persists across container restarts in a named volume
- backend/db/schema.sql creates the user, news_source, news, tools and knowledge_base tables
- The news table has a unique (title, published_date) index
- The mocha blueprint test asserts 404 for blueprint URLs (e.g. GET /user, GET /user/create) for every model
- A Waterline create/read round-trip test passes against the test DB
- A User created without a role gets RAD_USER
- Saving a User with an invalid role is rejected
- config/blueprints.js sets rest, shortcuts and actions to false
- .sailsrc disables the session, grunt, views, sockets, pubsub and csrf hooks
- No secrets are baked into the Docker images
- .env.example documents every required variable
- The GitHub Actions workflow runs lint, type-check, tests, builds and docker builds
- The workflow has a placeholder a11y stage

## Phase 2: Authentication and authorization

Goal: A UTS staff member can click Login on the home page and sign in via Entra ID/Okta, then land on a placeholder dashboard. The backend validates Bearer tokens statelessly, provisions the user via GET /api/me, enforces SUPER_ADMIN through a reusable policy and can call Graph /me on the user's behalf.

- **2.1 Stateless jose Bearer token policy (is-authenticated)** (stories: S55 4. Stateless Bearer token authentication policy using jose)
  Extend config/custom.js with the entra settings, all read from env:
- tenantId
- apiClientId
- issuer
- audience (api://<ENTRA_API_CLIENT_ID>)
- requiredScope access_as_user
- optional jwks override for tests

Add the helper api/helpers/verify-entra-token.ts. It verifies the token with jose jwtVerify against a cached createRemoteJWKSet built from the Entra v2 JWKS URL, or against the injected test key set. It checks issuer, audience, expiry and scope.

Add api/policies/is-authenticated.ts. It:
- parses the 'Authorization: Bearer' header
- returns res.unauthorized on a missing or invalid token
- attaches req.identity = {oid, name, email} from the claims

Add a typed Request augmentation for req.identity.

In config/policies.js, apply is-authenticated to '*' and set health/check to true.

Write integration tests using locally signed JWTs for: missing header, tampered, expired and wrong-audience tokens, a valid token, and the absence of session cookies.
- **2.2 GET /api/me user provisioning endpoint** (stories: S57 6. Provision or reuse User record on login via current-user endpoint)
  Add the helper api/helpers/upsert-current-user.ts. It finds a User by id = oid, or creates one with name, email and role RAD_USER. It also refreshes name and email on each call.

Add the action api/controllers/me/get.ts. It returns the User as JSON with snake_case fields.

Register 'GET /api/me': 'me/get' in config/routes.js.

Write integration tests for:
- first call creates the user
- second call creates no duplicate
- request without a token returns 401
- **2.3 is-super-admin policy and SUPER_ADMIN documentation** (stories: S58 7. Restrict management endpoints and UI controls to SUPER_ADMIN)
  Add api/policies/is-super-admin.ts. It:
- loads the User by req.identity.oid from the database
- returns res.forbidden unless role === UserRole.SUPER_ADMIN
- ignores any client-supplied role
- attaches req.currentUser for later actions

Prepare config/policies.js entries pattern (is-authenticated followed by is-super-admin) to be applied to news-sources, tools and knowledge-base create/update/destroy actions as they are added.

Cover the policy with a test using a dummy protected test action or a policy unit test.

Document in the backend README how to grant SUPER_ADMIN via a SQL UPDATE on the user table.
- **2.4 On-Behalf-Of service and GET /api/me/graph** (stories: S59 8. On-Behalf-Of token exchange for Microsoft Graph and downstream APIs)
  Add Entra client secret configuration to config/custom.js, read from env.

Add the helper api/helpers/acquire-obo-token.ts. It uses a lazily created @azure/msal-node ConfidentialClientApplication and acquireTokenOnBehalfOf with the incoming Bearer token and the requested scopes. It maps MSAL errors to typed results:
- interaction_required/consent -> CONSENT_REQUIRED
- invalid_grant and other errors -> UPSTREAM_ERROR

Add the action api/controllers/me/graph.ts. It calls Graph /me with native fetch and the OBO token, and returns the JSON. Map failures to exits as follows:
- CONSENT_REQUIRED -> forbidden-style response with code CONSENT_REQUIRED
- UPSTREAM_ERROR -> badGateway

Never log tokens or secrets.

Register 'GET /api/me/graph' in config/routes.js.

Write tests for 401, a mocked OBO success and a mocked OBO failure.
- **2.5 MSAL React auth provider and authenticated API client** (stories: S53 2. Entra ID single sign-on flow federated with UTS Okta, S54 3. Show an accessible error message when authentication fails)
  Add src/auth/msalConfig.ts, configured from VITE_ENTRA_CLIENT_ID, VITE_ENTRA_TENANT_ID, VITE_ENTRA_API_SCOPE and the redirect URI via src/config.ts. Use sessionStorage as the token cache.

Add src/auth/AuthProvider.tsx. It wraps MsalProvider, handles handleRedirectPromise and exposes:
- login (loginRedirect, auth code + PKCE)
- logout
- the auth error state

Wire the API client token provider to acquireTokenSilent for the API scope. When silent acquisition fails, fall back to a redirect.

Add src/api/me.ts (getMe) and src/auth/useCurrentUser.ts. The hook loads /api/me once after sign-in and exposes name and role.

When the client receives any 401 from the API, it triggers sign-out and sets an auth error.

Write vitest tests with mocked MSAL.
- **2.6 Home page with Login button and accessible auth error** (stories: S52 1. Home page with Login button, S53 2. Entra ID single sign-on flow federated with UTS Okta, S54 3. Show an accessible error message when authentication fails)
  Add src/pages/HomePage.tsx at '/'. It:
- shows a clearly labelled 'Login' button that calls loginRedirect
- redirects already-authenticated users to /dashboard
- shows sign-in failure, cancellation or backend-401 errors in a role='alert' region next to the Login button
- shows no chat bubble

Add src/auth/RequireAuth.tsx. It sends unauthenticated users to '/'.

Add a minimal protected /dashboard placeholder.

Style the page with CSS modules and tokens, with a visible focus ring and AA contrast.

Write vitest tests for:
- Login rendering
- redirect when signed in
- error alert
- **2.7 AdminOnly component for role-based UI controls** (stories: S58 7. Restrict management endpoints and UI controls to SUPER_ADMIN)
  Add src/components/AdminOnly.tsx. It uses useCurrentUser and renders its children only when role === 'SUPER_ADMIN'.

Add a shared role constant in src/auth/roles.ts that mirrors the backend enum.

Write vitest tests that cover the RAD_USER, SUPER_ADMIN and loading states.

Done when:
- Requests to protected endpoints without a token, or with a tampered, expired or wrong-audience token, return 401 with the UNAUTHENTICATED error body
- GET /api/health stays public
- No Set-Cookie header appears on any API response
- The first GET /api/me creates a User (oid, name, email, RAD_USER)
- Repeated GET /api/me calls create no duplicate User
- Integration tests cover 401 for /api/me and /api/me/graph
- The is-super-admin policy returns 403 for RAD_USER and allows SUPER_ADMIN, based on the DB role
- A unit/integration test covers the is-super-admin policy
- GET /api/me/graph maps OBO failures to JSON errors (CONSENT_REQUIRED/UPSTREAM_ERROR) instead of crashing
- The client secret appears only in backend env
- The home page shows an accessible Login button and redirects signed-in users to /dashboard
- Sign-in failure or cancellation shows a role='alert' message
- A 401 from the API signs the user out and shows the error
- The AdminOnly component renders children only for SUPER_ADMIN
- Vitest tests cover the AdminOnly component
- The backend README documents assigning SUPER_ADMIN by SQL UPDATE
- All lint, type-check, tests and docker builds pass

## Phase 3: Application shell, navigation and accessibility baseline

Goal: A signed-in user can navigate between Dashboard, My Proposals, Fast Track, News, Technology Tools and Knowledge Base pages inside a common accessible layout with breadcrumbs. CI runs an automated axe WCAG 2.2 AA audit and viewport checks.

- **3.1 Authenticated layout and protected routes for six pages** (stories: S60 1. Authenticated layout and protected routes for all application pages)
  Add src/components/layout/AppLayout.tsx with semantic header, primary nav, main (id target) and footer landmarks. It also has:
- a skip-to-content link
- the user's name from useCurrentUser
- a Sign out button
- a breadcrumb slot
- a chat slot placeholder

Register these routes under RequireAuth + AppLayout:
- /dashboard -> DashboardPage
- /proposals -> ProposalsPage
- /fast-track -> FastTrackPage
- /news -> news/NewsListPage
- /news/:id -> news/NewsDetailPage
- /tools -> ToolsPage
- /knowledge-base -> KnowledgeBasePage

Each page is a shell with an h1. The Dashboard shows a welcome message with the user's name.

Write vitest tests for the redirect when unauthenticated and for rendering inside the layout.
- **3.2 Accessible breadcrumb component** (stories: S62 3. Accessible breadcrumb navigation on every page)
  Add src/components/breadcrumb/Breadcrumb.tsx. It renders a nav with aria-label='Breadcrumb', an ordered list of router Links, and the last item with aria-current='page'. Links show a visible focus style.

Add a route-to-breadcrumb mapping, e.g. Home/Dashboard > News > <item title>, and support for detail pages supplying a dynamic label.

Render the breadcrumb in the AppLayout slot on every authenticated page.

Write vitest tests.
- **3.3 Accessible shared UI components and theme** (stories: S61 2. Accessibility baseline and automated WCAG 2.2 AA audit)
  Add these components in src/components/forms and src/components/errors:
- Button
- LinkButton
- TextField (label, aria-describedby for hint/error, aria-invalid)
- Checkbox
- ConfirmDialog (focus trap, Escape, returns focus)
- ErrorMessage (role='alert')
- LoadingState

Add a utility for decorative vs meaningful images.

Verify the tokens.css colours meet AA ratios and the focus indicators are visible.

Refactor HomePage and AppLayout to use these components.

Write vitest tests for labelling and ARIA behaviour.
- **3.4 Playwright + axe WCAG 2.2 AA audit with auth mock in CI** (stories: S61 2. Accessibility baseline and automated WCAG 2.2 AA audit)
  Add Playwright and @axe-core/playwright in frontend/e2e.

Add an e2e-only auth mode enabled by VITE_E2E_AUTH_MOCK=true. It replaces the MSAL provider with a fake signed-in user and is tree-shaken from production builds.

Add Playwright route interception for /api responses. Use RAD_USER and SUPER_ADMIN fixtures.

Add a11y specs that run axe with the wcag2a, wcag2aa, wcag21aa and wcag22aa tags. They visit home and every app page, including news detail. The specs must be extendable later for admin forms and chat. Each spec fails on any violation.

Add keyboard tab-order smoke checks.

Wire the a11y stage in .github/workflows/ci.yml to build and run the Playwright suite.
- **3.5 Desktop/laptop responsive layout and viewport tests** (stories: S63 4. Desktop and laptop responsive layout)
  Make the layout CSS fluid between 1280 and 1920px wide. Use max-width content, flex/grid and no fixed widths that cause overflow.

Add frontend/e2e viewport specs at 1280x720, 1366x768, 1440x900 and 1920x1080 for every page. They assert:
- document scrollWidth <= clientWidth
- no overlap of key landmarks (bounding box checks)

The specs run in the CI a11y stage.

Done when:
- All six routes render inside the layout with header, nav, main and a skip-to-content link
- Unauthenticated direct visits to the six routes redirect to '/'
- The breadcrumb is a nav landmark with aria-label 'Breadcrumb'
- The current breadcrumb item has aria-current='page'
- Breadcrumb links navigate to their parent pages
- The layout provides a breadcrumb slot
- The layout provides a chat bubble slot
- Shared Button, TextField, FormError and ErrorMessage components have labels/ARIA and visible focus
- vitest tests cover the shared components
- Playwright + axe audits of home and all app pages pass with no WCAG 2.2 A/AA violations, using the e2e auth mock with mocked /api
- Viewport tests at 1280x720, 1366x768, 1440x900 and 1920x1080 report no horizontal scroll
- The CI a11y stage runs the Playwright suite and fails on violations
- The e2e auth mock is absent from production builds

## Phase 4: Copilot chat integration

Goal: A signed-in user can open a collapsible Copilot chat bubble on every authenticated page and chat with the agent via Direct Line tokens issued by the backend. Tokens refresh automatically. History survives page navigation in sessionStorage. The conversation ID is saved on the user record. The Fast Track page opens the chat as a right-half panel.

- **4.1 Direct Line token helper and POST /api/chat/token** (stories: S64 1. Backend endpoint issuing Direct Line tokens for the signed-in user)
  Add DIRECT_LINE_SECRET and the Direct Line endpoint to config/custom.js, read from env.

Add the helper api/helpers/direct-line.ts. It provides generateToken(userId) and refreshToken(token), and calls Direct Line /v3/directline/tokens/generate and /refresh with native fetch. The Direct Line user ID is derived from the Entra oid, e.g. 'dl_<oid>'. Upstream failures map to UPSTREAM_ERROR.

Add the action api/controllers/chat/token.ts. It returns 200 with {token, conversation_id, expires_in}. Never log the secret or tokens.

Register 'POST /api/chat/token' in config/routes.js.

Write integration tests with a mocked fetch for:
- 401 without a token
- success
- upstream failure returning 502
- **4.2 POST /api/chat/token/refresh endpoint** (stories: S65 2. Refresh Direct Line token before expiry)
  Add the action api/controllers/chat/refresh-token.ts. It:
- takes input {token}, required
- calls the direct-line refresh helper
- returns {token, conversation_id, expires_in}
- maps upstream failure to badGateway

Register 'POST /api/chat/token/refresh' in config/routes.js.

Write integration tests for 401, 400 on missing token, success and 502.
- **4.3 PUT /api/me/conversation endpoint** (stories: S68 5. Persist Copilot conversation ID on the user record)
  Add the action api/controllers/me/update-conversation.ts. It:
- takes input conversationId, required, maxLength 255
- updates conversation_id only on the User whose id is req.identity.oid, after upsert
- returns the updated User

Register 'PUT /api/me/conversation' in config/routes.js.

Write integration tests for 401, 400 and success, and assert that other users' records are untouched.
- **4.4 Frontend chat API and useDirectLine with token refresh** (stories: S65 2. Refresh Direct Line token before expiry)
  Add src/api/chat.ts with getChatToken, refreshChatToken and saveConversationId (PUT /api/me/conversation).

Add src/chat/useDirectLine.ts. It:
- obtains a token
- creates a botframework-webchat createDirectLine connection, resuming the conversation ID and watermark when available
- schedules a refresh at about 80% of expires_in and updates the connection without losing the conversation
- on refresh failure, exposes an accessible error state and fetches a fresh token

Write vitest tests with fake timers.
- **4.5 ChatProvider and collapsible ChatBubble with WebChat** (stories: S66 3. Collapsible Copilot chat bubble with React WebChat on every page)
  Add src/chat/ChatProvider.tsx, a context exposing:
- open
- close
- toggle
- startOrResume
- mode ('bubble' | 'panel')
- the directLine instance

Add src/chat/ChatBubble.tsx. It is fixed bottom-right, a collapsed toggle button with an accessible name and aria-expanded. When expanded, it renders the botframework-webchat ReactWebChat with the user ID. Escape or the close button collapses it and returns focus to the toggle.

Mount the provider and bubble only inside AppLayout's chat slot, never on HomePage.

Style the bubble with CSS modules and tokens.

Write vitest tests for keyboard and ARIA behaviour.
- **4.6 Conversation ID persistence and sessionStorage chat history** (stories: S68 5. Persist Copilot conversation ID on the user record, S69 6. Keep chat history in session storage across page navigation)
  In ChatProvider, call saveConversationId once a Direct Line conversation is established or changes.

Add src/chat/chatHistory.ts. It:
- stores the conversation ID, watermark and activities in sessionStorage only
- restores them so WebChat shows prior messages after route changes
- is cleared on sign-out from AuthProvider.logout

Write vitest tests that assert localStorage is never used and that the history is cleared on logout.
- **4.7 Fast Track page with half-page ChatPanel** (stories: S67 4. Fast Track page with half-page chat panel)
  Add src/chat/ChatPanel.tsx. It renders the shared WebChat connection as a right-half viewport panel with a labelled region, a heading and a Close button. The page content remains visible on the left.

Update FastTrackPage with a 'Start fast track' button. It calls ChatProvider startOrResume in panel mode and continues the existing conversation, pending a decision on the open question. The bubble is hidden while the panel is open. Closing the panel returns focus to the button.

Write vitest tests.
- **4.8 E2E accessibility and viewport checks for chat** (stories: S61 2. Accessibility baseline and automated WCAG 2.2 AA audit, S63 4. Desktop and laptop responsive layout, S66 3. Collapsible Copilot chat bubble with React WebChat on every page, S67 4. Fast Track page with half-page chat panel)
  Extend the frontend/e2e suite with a mocked /api/chat/token and a stubbed Direct Line (route interception).

Add these checks:
- axe audits for the collapsed bubble, the expanded bubble and the open Fast Track panel
- keyboard checks for Enter/Space/Escape and focus return
- viewport checks at all four resolutions, asserting no horizontal scroll and no overlap of the bubble/panel with primary controls

Done when:
- POST /api/chat/token returns {token, conversationId, expires_in} using a user ID derived from the Entra oid
- POST /api/chat/token/refresh returns a new token
- Both chat token endpoints return 401 without a token
- Direct Line failures return 502 UPSTREAM_ERROR
- The Direct Line secret never appears in responses, logs or the bundle
- PUT /api/me/conversation updates only the caller's conversation_id
- PUT /api/me/conversation returns 401 without a token
- Integration tests cover the conversation endpoint with mocked Direct Line
- The chat bubble appears bottom-right on all authenticated pages and not on the home page
- The chat bubble has an accessible name and aria-expanded
- Enter/Space expands the chat
- Escape collapses the chat and returns focus
- The token refresh is scheduled before expiry
- A refresh failure shows an alert and acquires a new token
- Chat history persists across navigation in sessionStorage only and is cleared on sign-out
- Fast Track 'Start fast track' opens a right-half panel
- Closing the Fast Track panel returns focus to the 'Start fast track' button
- axe audits pass for the bubble and the Fast Track panel
- Viewport tests pass with the bubble and the Fast Track panel open

## Phase 5: News: sources, ingestion and pages

Goal: A SUPER_ADMIN can add, edit and delete RSS news sources from the News page. A daily job ingests feed items into the News table. Any signed-in user can browse the News list and detail pages and sees the latest news on the Dashboard.

- **5.1 Audit-field helper and news-sources CRUD API** (stories: S70 1. NewsSource model and admin CRUD API with automatic audit fields, S58 7. Restrict management endpoints and UI controls to SUPER_ADMIN)
  Add the reusable helper api/helpers/apply-audit-fields.ts. It sets created_by/created_date on create and updated_by/updated_date on create and update from the acting user and now. It strips any client-supplied id and audit fields.

Add these actions in api/controllers/news-sources/:
- list.ts: GET, ordered by id
- create.ts: rss_feed required and isURL, returns 201; a duplicate returns 400
- update.ts: PATCH, returns 200 or 404
- destroy.ts: DELETE, returns 204 or 404

Register the explicit routes in config/routes.js.

In config/policies.js, apply is-authenticated followed by is-super-admin to create, update and destroy.

Write integration tests for:
- 401
- 403 for RAD_USER
- 400 validation
- 201/200/204
- 404
- audit fields ignoring client values
- **5.2 News list and detail endpoints** (stories: S73 4. News list and detail REST endpoints)
  Add the actions api/controllers/news/list.ts and news/get.ts:
- list returns a bare array sorted by published_date DESC
- get takes id as a numeric input and returns the item or notFound

Register 'GET /api/news' and 'GET /api/news/:id' in config/routes.js.

Write integration tests for ordering, 404 and 401.
- **5.3 RSS ingestion helper with per-feed isolation** (stories: S72 3. News model and daily RSS ingestion cron job)
  Add the helper api/helpers/ingest-news.ts. It:
- loads all NewsSource records
- fetches and parses each feed with rss-parser
- maps each item to title, description (content snippet/description) and published_date (pubDate/isoDate, falling back to now), with created_date set to now
- inserts while skipping existing (title, published_date) pairs
- catches errors per feed and logs them with sails.log.warn, then continues with the next feed
- logs an info summary of feeds processed, items inserted and failures

Write unit tests with fixture XML and a mocked parser covering:
- parsing
- storage
- de-duplication
- a malformed or unreachable feed not stopping other feeds
- **5.4 news-cron Sails hook for daily ingestion** (stories: S72 3. News model and daily RSS ingestion cron job)
  Add the custom hook backend/api/hooks/news-cron/index.ts. Using node-cron, it schedules ingest-news once per day. The cron expression and timezone come from config/custom.js, read from env, defaulting to 02:00 Australia/Sydney.

The hook is disabled in tests unless explicitly enabled. It stops the schedule on Sails lower.

Write a unit test that the hook registers the schedule and invokes the helper.

Document the variables in .env.example.
- **5.5 Dashboard endpoint and Dashboard page content** (stories: S73 4. News list and detail REST endpoints, S60 1. Authenticated layout and protected routes for all application pages)
  Add the action api/controllers/dashboard/get.ts. It returns:
- user (upserted via upsert-current-user)
- news: latest 10 by published_date DESC
- tools: all Tools ordered by name

Register 'GET /api/dashboard' in config/routes.js. Write integration tests for 401 and the response shape.

Add frontend src/api/dashboard.ts.

Update DashboardPage to show:
- a welcome message with the user's name
- a latest-news list linking to /news/:id
- a tools list with icon images (alt = name), as external links

Handle loading and error states with the shared components.
- **5.6 News list and detail pages** (stories: S73 4. News list and detail REST endpoints, S62 3. Accessible breadcrumb navigation on every page)
  Add frontend src/api/news.ts with listNews and getNews.

Implement news/NewsListPage. It shows items newest first with title, formatted published date and a link to the detail page.

Implement news/NewsDetailPage. It shows the title, published date and description rendered as plain text. It shows an accessible not-found message for a 404 and sets a dynamic breadcrumb label (News > title).

Write vitest tests.
- **5.7 Inline news source management UI for SUPER_ADMIN** (stories: S71 2. News source management UI for admins)
  Add frontend src/api/newsSources.ts with list, create, update and remove functions.

Add a NewsSourceManager section rendered inline on NewsListPage, wrapped in AdminOnly. It has:
- a list of sources with Edit and Delete buttons
- an add/edit form using TextField for the RSS feed URL, with client-side URL validation
- server VALIDATION_ERROR details mapped to field errors with aria-describedby
- delete behind ConfirmDialog
- focus management after save and delete
- a refresh of the list after each change

Write vitest tests covering:
- hidden for RAD_USER
- add/edit/delete flows
- error association
- **5.8 E2E accessibility**

Done when:
- The news-sources CRUD endpoints return 201, 200 and 204, with 404 for unknown ids
- news-sources returns 400 for an invalid or missing rss_feed
- news-sources returns 403 for RAD_USER on create, update and delete
- news-sources returns 401 without a token
- Audit fields are set server-side and client values are ignored
- GET /api/news is ordered by published_date DESC
- GET /api/news/:id returns the item, or 404 for an unknown id
- News endpoints return 401 without a token
- The news-cron hook schedules a daily run
- Unit tests cover feed parsing, storage with de-duplication on (title, published_date), and per-feed failure isolation with a warn log
- GET /api/dashboard returns {user, news (latest 10), tools}
- GET /api/dashboard returns 401 without a token
- The Dashboard page renders latest news and tools
- The News list and detail pages render with breadcrumbs (News > item title)
- The news source management UI is visible only to SUPER_ADMIN
- Deleting a news source requires confirmation
- Field errors are announced and associated with their inputs
- axe audits for the News pages, the Dashboard and the admin forms pass
- All CI stages pass
