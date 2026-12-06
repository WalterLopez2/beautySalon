# Imagen del salon: la API y, en el hosting, tambien la pagina (un solo
# servicio, ver docs/arquitectura.md). Se construye desde la raiz del
# repositorio, porque es un workspace de pnpm y el lockfile vive ahi:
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

# ----- 2. La pagina (build de Vite, con su CSP en index.html) -----
FROM node:22-bookworm-slim AS pagina
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@11.21.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY frontend/package.json frontend/
COPY backend/package.json backend/
RUN pnpm install --frozen-lockfile --filter frontend

COPY frontend frontend
RUN pnpm --filter frontend build

# ----- 3. Imagen final -----
FROM node:22-bookworm-slim
WORKDIR /app

COPY --from=dependencias /app/node_modules ./node_modules
COPY --from=dependencias /app/backend/node_modules ./backend/node_modules
COPY backend/package.json backend/tsconfig.json backend/
COPY backend/src backend/src
COPY backend/migraciones backend/migraciones
COPY --from=pagina /app/frontend/dist ./pagina

WORKDIR /app/backend
# Sin permisos de administrador: si alguien lograra ejecutar codigo en la API,
# no podria tocar el resto del contenedor.
USER node

# Dentro del contenedor hay que escuchar en todas las interfaces; desde
# afuera solo se llega por el puerto que publique el hosting o compose.
# CARPETA_DE_LA_PAGINA: la API tambien sirve la pagina (en compose la sirve
# nginx, que va delante, y esto no molesta).
# PROXIES_DE_CONFIANZA=1: esta imagen siempre corre detras de un proxy (el del
# hosting o el nginx de compose), y solo ese puede llegar al puerto.
ENV PORT=3000 \
    DIRECCION_DE_ESCUCHA=0.0.0.0 \
    CARPETA_DE_LA_PAGINA=/app/pagina \
    PROXIES_DE_CONFIANZA=1
EXPOSE 3000

# El hosting y compose saben si la API sigue viva. /api/salud no pide HTTPS.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/api/salud').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"

# Modo produccion: primero pone la base al dia (solo aplica las migraciones
# que faltan) y, SOLO si salio bien, levanta la API. Si una migracion falla,
# la API no arranca y el hosting sigue con la version anterior.
# Exige SOLO_HTTPS=true y un proxy de confianza (el del hosting). Para probar
# en tu computadora, compose cambia este comando.
# `exec`: la API recibe directo la senal de apagado del hosting.
CMD ["sh", "-c", "node_modules/.bin/tsx src/scripts/prepararBaseDeDatos.ts && exec node_modules/.bin/tsx src/index.ts --produccion"]
