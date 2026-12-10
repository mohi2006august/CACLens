# CACLens web app (Next.js). Build context is the repo root (pnpm workspace + lockfile):
#   docker build -f web/Dockerfile .
FROM node:24-slim AS build
RUN npm install -g pnpm@11.9.0
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY web/package.json web/
RUN pnpm install --frozen-lockfile
COPY web/ web/
RUN pnpm --filter web build

FROM node:24-slim
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build --chown=node:node /app /app
USER node
WORKDIR /app/web
EXPOSE 3000
# API_URL (where the server reaches the API) and CACLENS_API_KEY are read at request time.
CMD ["node", "node_modules/next/dist/bin/next", "start", "--hostname", "0.0.0.0", "--port", "3000"]
