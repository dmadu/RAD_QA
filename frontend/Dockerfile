# syntax=docker/dockerfile:1
#
# RAD frontend (React + Vite) - multi-stage build.
#
#   build  : Node 20, runs the Vite production build
#   runtime: nginx:1.27-alpine serving dist/ with nginx.conf
#            (SPA fallback + /api proxy to backend:1337)
#
# VITE_* values are public, non-secret identifiers that Vite inlines into the
# browser bundle. They are declared in the build stage only.

############################
# Build stage
############################
FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# Public build-time configuration read by src/config.ts (import.meta.env.VITE_*)
ARG VITE_ENTRA_TENANT_ID
ARG VITE_ENTRA_CLIENT_ID
ARG VITE_ENTRA_API_SCOPE
ARG VITE_ENTRA_REDIRECT_URI

ENV VITE_ENTRA_TENANT_ID=$VITE_ENTRA_TENANT_ID \
    VITE_ENTRA_CLIENT_ID=$VITE_ENTRA_CLIENT_ID \
    VITE_ENTRA_API_SCOPE=$VITE_ENTRA_API_SCOPE \
    VITE_ENTRA_REDIRECT_URI=$VITE_ENTRA_REDIRECT_URI

COPY . .
RUN npm run build

############################
# Runtime stage
############################
FROM nginx:1.27-alpine AS runtime

# Replace the default server block with the RAD config.
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Static SPA bundle only.
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
