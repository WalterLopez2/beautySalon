# Imagen de la API del salon. Se construye desde la raiz del repositorio,
# porque es un workspace de pnpm y el lockfile vive ahi:
#
#   docker build -f backend/Dockerfile -t beautysalon-api .
#
# Las variables (base de datos, TOKEN_SECRETO...) las pone quien la ejecuta:
# el hosting o docker compose. Ningun .env entra en la imagen.

# ----- 1. Dependencias de produccion (sin vitest, TypeScript ni tipos) -----
FROM node:22-bookworm-slim AS dependencias
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@11.21.0 --activate

# Solo los manifiestos: si el codigo cambia y las dependencias no, Docker
# reutiliza esta capa y no vuelve a instalar nada.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN pnpm install --frozen-lockfile --prod --filter backend

# ----- 2. Imagen final -----
FROM node:22-bookworm-slim
WORKDIR /app

COPY --from=dependencias /app/node_modules ./node_modules
COPY --from=dependencias /app/backend/node_modules ./backend/node_modules
COPY backend/package.json backend/tsconfig.json backend/
COPY backend/src backend/src
COPY backend/migraciones backend/migraciones

WORKDIR /app/backend
# Sin permisos de administrador: si alguien lograra ejecutar codigo en la API,
# no podria tocar el resto del contenedor.
USER node

# Dentro del contenedor hay que escuchar en todas las interfaces; desde
# afuera solo se llega por el puerto que publique el hosting o compose.
ENV PORT=3000 \
    DIRECCION_DE_ESCUCHA=0.0.0.0
EXPOSE 3000

# El hosting y compose saben si la API sigue viva. /api/salud no pide HTTPS.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/api/salud').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"

# Modo produccion: exige SOLO_HTTPS=true y un proxy de confianza (el del
# hosting). Para probar en tu computadora, compose cambia este comando.
CMD ["node_modules/.bin/tsx", "src/index.ts", "--produccion"]
