FROM node:24.23.0-bookworm-slim AS base
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN chown node:node /app && openssl version
USER node

FROM base AS migrate
COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node prisma ./prisma
RUN npm ci --no-audit --no-fund
CMD ["npm", "run", "migrate"]

FROM base AS runtime
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY --from=migrate --chown=node:node /app/node_modules/.prisma ./node_modules/.prisma
COPY --chown=node:node src ./src
EXPOSE 3000
CMD ["node", "src/server.js"]
