# syntax=docker/dockerfile:1

# -----------------------------------------------------------------------------
# Stage 1: Build dell'applicazione Svelte 5 PWA con Bun
# -----------------------------------------------------------------------------
FROM oven/bun:1-alpine AS builder

WORKDIR /app

# Installa le dipendenze sfruttando il layer caching
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile || bun install

# Copia i sorgenti ed esegui la build di produzione
COPY . .
RUN bun run build

# -----------------------------------------------------------------------------
# Stage 2: Runtime Nginx Alpine super leggero (~15MB)
# -----------------------------------------------------------------------------
FROM nginx:alpine-slim AS runner

# Configurazione Nginx con supporto SPA e caching asset PWA
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copia i file statici generati da Vite
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
