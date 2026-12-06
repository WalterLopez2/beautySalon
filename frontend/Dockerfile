# Imagen de la pagina del salon: compila con Vite y la sirve con nginx, que
# ademas manda /api a la API. Asi la pagina y la API quedan en el mismo
# dominio, como pide la cookie de sesion (ver docs/adr/ADR-002-auth.md).
# Se construye desde la raiz del repositorio (workspace de pnpm):
#
#   docker build -f frontend/Dockerfile -t beautysalon-web .

# ----- 1. Compilar -----
FROM node:22-bookworm-slim AS compilacion
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@11.21.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY frontend/package.json frontend/
COPY backend/package.json backend/
RUN pnpm install --frozen-lockfile --filter frontend

COPY frontend frontend
# Revisa los tipos (tsc -b) y genera frontend/dist con la politica de
# contenido (CSP) ya puesta en index.html.
RUN pnpm --filter frontend build

# ----- 2. Servir -----
# La variante "unprivileged" corre nginx sin permisos de administrador, en el
# puerto 8080.
FROM nginxinc/nginx-unprivileged:1.27-alpine

# Al arrancar, nginx reemplaza ${API_UPSTREAM} en la plantilla. compose le
# pasa "api:3000"; en un hosting, la direccion interna de la API.
ENV API_UPSTREAM=api:3000
COPY frontend/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=compilacion /app/frontend/dist /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
