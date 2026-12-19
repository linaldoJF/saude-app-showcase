FROM node:24.23.0-bookworm-slim AS build
WORKDIR /app
RUN chown node:node /app
USER node
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY --chown=node:node index.html vite.config.js postcss.config.js tailwind.config.js ./
COPY --chown=node:node src ./src
COPY --chown=node:node public ./public
ARG VITE_HISTORICO_IA=0
ENV VITE_API_URL=/api
RUN npm run build

FROM nginx/nginx-unprivileged:1.31.11-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
USER 101
EXPOSE 8080
