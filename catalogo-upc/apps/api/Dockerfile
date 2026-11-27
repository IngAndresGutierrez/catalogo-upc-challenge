# syntax=docker/dockerfile:1
# Imagen de la API (HU-E2). Contexto de build: catalogo-upc/ (raíz del monorepo).

FROM node:22-alpine AS deps
WORKDIR /app
# npm ci necesita el lockfile y los package.json de todos los workspaces.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY e2e/package.json e2e/
RUN npm ci --workspace @goes/api --ignore-scripts

FROM deps AS build
# prisma.config.ts exige DATABASE_URL al cargarse; para generar el cliente basta un valor de relleno.
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build
COPY apps/api apps/api
RUN npm exec --workspace @goes/api -- prisma generate \
 && npm run build --workspace @goes/api

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /app/apps/api/package.json /app/apps/api/prisma.config.ts ./apps/api/
COPY --from=build /app/apps/api/prisma ./apps/api/prisma
COPY --from=build /app/apps/api/dist ./apps/api/dist
WORKDIR /app/apps/api
USER node
EXPOSE 3000
# Migraciones al arrancar (D-20); en producción irían en un job aparte.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
