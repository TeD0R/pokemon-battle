# syntax=docker/dockerfile:1
#
# Stages:
#   dev    Vite dev server with live reload (compose bind-mounts the source)
#   build  type-check, unit tests and the production bundle
#   web    the production bundle served by nginx
#
# Vite 8 and Vitest 5 need Node 22.12 or newer.
ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Exactly what package-lock.json pins; the hash lets the dev container notice a
# changed lockfile and reinstall (see the dev command below).
RUN npm ci --no-audit --no-fund \
 && sha1sum package-lock.json > node_modules/.lockfile.sha1

FROM deps AS dev
COPY . .
EXPOSE 5173
# compose keeps node_modules in a volume; if package-lock.json changed since that
# volume was filled, install again before starting the dev server. `npm ci` only
# reads the bind-mounted lockfile, so it never rewrites the host's copy.
CMD ["sh", "-c", "sha1sum -c --status node_modules/.lockfile.sha1 2>/dev/null || { npm ci --no-audit --no-fund && sha1sum package-lock.json > node_modules/.lockfile.sha1; }; exec npm run dev -- --host 0.0.0.0 --port 5173 --strictPort"]

FROM deps AS build
COPY . .
RUN npm test && npm run build

FROM nginx:stable-alpine AS web
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
