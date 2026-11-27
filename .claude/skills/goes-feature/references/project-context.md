# Contexto del proyecto — Catálogo de Productos UPC

## Stack (obligatorio, no negociable)
- API: Node.js 22 LTS + NestJS + TypeScript, puerto **3000**.
- ORM: Prisma (migraciones versionadas).
- BD: PostgreSQL 16 del `docker-compose.yml` entregado (`postgresql://prueba:prueba123@localhost:5432/productos_upc`). El CSV está montado en el contenedor en `/data/productos.csv`.
- Web: Next.js (App Router) + React + TypeScript + Tailwind + shadcn/ui, puerto **3001**.
- Formularios: react-hook-form + zod (esquemas compartidos o espejados con los DTO de la API).
- Pruebas: Jest (API y lógica web), Testing Library (componentes), Playwright (E2E).

## Estructura del repositorio
```
/                              # raíz: material entregado, sin modificar
├─ PruebaTecnica_Productos_UPC.pdf
├─ README.md                   # original + sección "Solución" (arranque rápido → catalogo-upc/)
├─ data/productos.csv          # CSV entregado (montado en el contenedor en /data)
├─ docker-compose.yml          # el entregado (HU-E2 añade healthcheck de la API)
├─ .env / .env.example         # solo variables POSTGRES_* que lee el compose
├─ .claude/skills/             # skills + goes-feature (debe quedar en la raíz para Claude Code)
└─ catalogo-upc/               # TODA la solución (monorepo npm workspaces)
   ├─ package.json             # workspaces: apps/* (+ e2e cuando exista)
   ├─ .env / .env.example      # variables de la API y del Front (se versiona, requisito del PDF)
   ├─ .nvmrc                   # 22
   ├─ README.md                # documentación completa del proyecto
   ├─ apps/
   │  ├─ api/                  # NestJS: prisma/, src/{auth,products,categories,load,health,common,prisma,cli}/
   │  └─ web/                  # Next.js: src/{app,components/ui,features/<dominio>,lib}/
   ├─ e2e/                     # Playwright (playwright.config.ts, tests/, pages/, fixtures/)
   └─ docs/
      ├─ analisis-prueba.md    # análisis del PDF
      ├─ decisions.md          # ADR ligeros (D-NN)
      └─ features/HU-XX.md     # specs materializadas por goes-feature
```

## Versiones fijadas (aprendido en HU-01)
- Node 22 LTS: `export PATH=$(echo ~/.nvm/versions/node/v22*/bin):$PATH` antes de usar npm/npx en la shell de la herramienta.
- Prisma **7.10.1** + `@prisma/adapter-pg` (Prisma 8 es RC). Cliente generado en `apps/api/src/generated/prisma` (`moduleFormat = "cjs"`).
- `@nestjs/config@^4`: la v12 es ESM puro y rompe Nest 11.
- Jest compila con `apps/api/tsconfig.spec.json` (CommonJS) para que el `import()` dinámico de Prisma funcione.
- Integración de la API: `test/create-test-app.ts` (usa `configureApp` de `src/app.setup.ts`) contra `productos_upc_test`, que se recrea en `test/setup/global-setup.ts`.

## Bootstrap (solo si falta una pieza; dentro de `catalogo-upc/`)
1. Hecho en HU-01: git, `.env`, monorepo, `apps/api`.
2. Web: `npx create-next-app@latest apps/web --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --skip-install`, luego `npx shadcn@latest init` dentro de `apps/web`. Script `dev` con `-p 3001`.
3. E2E: `npm init playwright@latest` en `e2e/` (añadir `e2e` a `workspaces`) con `webServer` que levanta API y web.
4. Scripts en `catalogo-upc/package.json`: `dev`, `lint`, `typecheck`, `test`, `test:e2e`, `db:up`, `db:migrate`, `db:load`, `db:setup`.
Commit por paso.

## Modelo de datos (conceptual del PDF; físico propuesto)
- `Category(id, code UNIQUE)` 1—N `SubCategory(id, code UNIQUE, categoryId FK)` 1—N `Product(id, upcCode BIGINT UNIQUE, upcDescription, subCategoryId FK, dateAdded timestamptz, updatedDate timestamptz, addedBy, modifiedBy)`.
- El producto referencia solo la subcategoría; la categoría se deriva (CA HU-01 #2: pertenece a una sola SubCategoría).
- `User(id, username UNIQUE, password, role enum(admin, manager))`.
- Ver `spec-traps.md` para la carga del CSV y la columna de contraseña.

## Contrato de API (mínimo del PDF)
| Método | Ruta | Token | Rol |
|---|---|---|---|
| GET | `/auth/login?username=&password=` (header `X-Jwt-Secret`) → `{ accessToken }` | No | — |
| GET | `/products` | Sí | admin, manager |
| GET | `/products/:id` | Sí | admin, manager |
| POST | `/products` (token en body, campo `token`) | Sí | admin |
| PUT/PATCH | `/products/:id` (token en body) | Sí | admin |
| GET | `/products/:id/delete` (token: ver T-07) | Sí | admin |
| GET | `/categories` | Sí | admin, manager |
| GET | `/categories/:categoryCode/subcategories` | Sí | admin, manager |
| POST | `/load` (carga inicial) | No | — |
| GET | `/health` (HU-E2) | No | — |

- Todas las peticiones llevan `X-Jwt-Secret`. GET: token en `Authorization: Bearer`. Crear/editar/eliminar: token en el body (`token`).
- JWT HS256 con el rol en el payload, sin expiración.
- Sin token o inválido → 401. Manager en escritura → 403. Id inexistente → 404. Validación → 400 indicando el campo. UPC duplicado → 409 (documentar; el PDF solo pide "informar").
- Fechas: UTC ISO 8601 `YYYY-MM-DDTHH:mm:ssZ` (sin milisegundos) en entrada y salida.
- Nombre del producto en la API: `upcDescription`.
- CORS abierto a cualquier origen.

### Formato de error (ExceptionFilter global)
```json
{ "statusCode": 400, "error": "Bad Request", "message": "upcCode es obligatorio", "fields": { "upcCode": "obligatorio" }, "path": "/products", "timestamp": "2026-01-15T14:30:00Z" }
```
Para 500 ver trampa T-06 (detalle técnico).

## Usuarios sembrados por la carga
| Usuario | Contraseña | Rol |
|---|---|---|
| admin@prueba.local | Admin123! | admin |
| manager@prueba.local | Manager123! | manager |

## Front: almacenamiento de sesión
Token en `localStorage` (requisito). `JWT_SECRET` en `NEXT_PUBLIC_JWT_SECRET`. Logout borra el token y redirige a `/login`.
