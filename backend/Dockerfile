# syntax=docker/dockerfile:1
#
# RAD backend (Sails.js + TypeScript) - multi-stage build.
#
#   build : installs all dependencies and runs the existing `npm run build`
#           script (tsc + scripts/copy-assets.mjs) to produce dist/
#   deps  : installs production dependencies only
#   runtime: production node_modules + dist/ only, runs as non-root user
#
# No .env file and no secret values are ever copied into any stage.
# All configuration is supplied at runtime through environment variables.

############################
# Build stage
############################
FROM node:20-alpine AS build

WORKDIR /app

# Install all dependencies (including dev) from the committed lockfile.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# Copy sources (see .dockerignore: node_modules, dist, .env*, coverage excluded)
# and run the existing build script (tsc + scripts/copy-assets.mjs).
COPY . .
RUN npm run build

############################
# Production dependencies
############################
FROM node:20-alpine AS deps

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

############################
# Runtime stage
############################
FROM node:20-alpine AS runtime

ENV NODE_ENV=production \
    PORT=1337

WORKDIR /app

# Production dependencies and compiled output only.
COPY --from=deps --chown=node:node /app/package.json ./package.json
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist

# Sails resolves adapters and installed hooks from <appPath>/node_modules.
# If the app lifts with dist/ as its appPath, make node_modules visible there
# too (a symlink, so nothing is duplicated). Harmless if appPath is /app.
RUN if [ ! -e /app/dist/node_modules ]; then ln -s /app/node_modules /app/dist/node_modules; fi \
 && if [ ! -e /app/dist/package.json ]; then cp /app/package.json /app/dist/package.json; fi \
 && chown -h node:node /app/dist/node_modules /app/dist/package.json

# Run as the unprivileged user shipped with the official node image.
USER node

EXPOSE 1337

CMD ["node", "dist/app.js"]
