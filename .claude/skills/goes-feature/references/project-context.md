# Contexto del proyecto — Catálogo de Productos UPC

## Stack (obligatorio, no negociable)
- API: Node.js 22 LTS + NestJS + TypeScript, puerto **3000**.
- ORM: Prisma (migraciones versionadas).
- BD: PostgreSQL 16 del `docker-compose.yml` entregado (`postgresql://prueba:prueba123@localhost:5432/productos_upc`). El CSV está montado en el contenedor en `/data/productos.csv`.
- Web: Next.js (App Router) + React + TypeScript + Tailwind + shadcn/ui, puerto **3001**.
- Formularios: react-hook-form + zod (esquemas compartidos o espejados con los DTO de la API).
- Pruebas: Jest (API y lógica web), Testing Library (componentes), Playwright (E2E).

## Estructura del monorepo (npm workspaces)
```
/
├─ docker-compose.yml        # el entregado, extendido (healthcheck API en HU-E2)
├─ .env / .env.example       # .env se versiona (requisito del enunciado)
├─ package.json              # workspaces: apps/*, e2e
├─ apps/
│  ├─ api/                   # NestJS
│  │  ├─ prisma/schema.prisma, prisma/migrations/
│  │  └─ src/{auth,products,categories,load,health,common,prisma}/
│  └─ web/                   # Next.js
│     └─ src/{app,components/ui,features/<dominio>,lib}/
├─ e2e/                      # Playwright (playwright.config.ts, tests/, pages/, fixtures/)
├─ docs/features/HU-XX.md    # specs materializadas por goes-feature
├─ docs/analisis-prueba.md   # análisis del PDF (entregables, CA, evaluación)
├─ docs/decisions.md         # ADR ligeros (una entrada por decisión)
└─ .claude/skills/           # skills y orquestador goes-feature (reemplaza la carpeta ia/ del PDF)
```

## Bootstrap (solo si no existe)
1. `git init`, `.gitignore` (node_modules, dist, .next, playwright-report, test-results). Commit `chore: init repo`.
2. `cp .env.example .env` si falta; `docker compose up -d`.
3. API: `npx @nestjs/cli new api --directory apps/api --package-manager npm --skip-git --strict`.
4. Web: `npx create-next-app@latest apps/web --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm`, luego `npx shadcn@latest init` dentro de `apps/web`. Script `dev` con `-p 3001`.
5. E2E: `npm init playwright@latest` en `e2e/` con `webServer` que levanta API y web.
6. Scripts raíz: `dev`, `lint`, `typecheck`, `test`, `test:e2e`, `db:migrate`, `db:load`.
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
