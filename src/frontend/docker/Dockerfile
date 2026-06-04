# Production image for the Next.js frontend.
#
# Multi-stage build:
#   deps    -- install node_modules from the lockfile
#   builder -- compile the Next.js app (npm run build)
#   runner  -- minimal runtime that serves the built app (npm run start)
#
# NOTE: build with src/frontend as the context so the COPY paths resolve, e.g.:
#   docker build -f docker/Dockerfile -t bookstore-frontend .
# (docker-compose in the repo root already sets this context.)

# --- deps -------------------------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# --- builder ----------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Next bakes the "/api/*" rewrite destination into the build, so the backend URL
# must be present at build time. Defaults to the compose service hostname.
ARG BACKEND_INTERNAL_URL=http://backend:8080
ENV BACKEND_INTERNAL_URL=$BACKEND_INTERNAL_URL
RUN npm run build

# --- runner -----------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# Bind to all interfaces so the port is reachable from outside the container.
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.ts ./next.config.ts

EXPOSE 3000
CMD ["npm", "run", "start"]