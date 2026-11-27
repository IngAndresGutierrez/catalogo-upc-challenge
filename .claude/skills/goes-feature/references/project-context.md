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
- `@nestjs/jwt@11.0.2` (la v12 también es ESM puro). Regla: antes de instalar un paquete `@nestjs/*`, revisar con `npm view <pkg> type` que no sea `module`.
- Next **16.4** (`cacheComponents`, `partialPrefetching`): leer `node_modules/next/dist/docs/` antes de usar APIs nuevas. El `.env` se carga en `next.config.ts` con `dotenv` (no con `loadEnvConfig`, que devuelve su caché). Las rutas protegidas usan `SessionGate` (`useSyncExternalStore`), no `use(browser())`; la validación instant es `manual-warning` (D-13).
- React fijado en 19.3.1 en `apps/web` para no duplicarlo (si aparece "Cannot read properties of null (reading 'useState')" en Jest, hay dos copias de React).
- Web: `lib/http-client.ts` concentra el contrato (X-Jwt-Secret siempre, Bearer en GET, `token` en el body de las escrituras); `lib/api.ts` exporta `api` y `sessionStore`; los datos van con TanStack Query (`features/<dominio>/api.ts` con `xxxKeys`).
- E2E: workspace `@goes/e2e` (instalar con `--workspace=@goes/e2e`), con `support/env.ts`, `support/api.ts` (`apiLogin`), page objects en `pages/` y sesiones guardadas en `.auth/{admin,manager}.json` por el proyecto `setup`. Usar `test.use({ storageState: authFile("admin") })`.
- Integración de la API: `test/create-test-app.ts` (usa `configureApp` de `src/app.setup.ts`; acepta `controllers` extra para probar guards con endpoints de prueba) contra `productos_upc_test`, que se recrea en `test/setup/global-setup.ts`.

## Lecciones de HU-02
- Encadenar los checks con `&&` (nunca `;`) antes de cada commit: un `grep` al final de una cadena con `;` esconde fallos.
- Interfaces usadas en firmas decoradas de Nest (`@CurrentUser() user: AuthUser`) → `import type` (TS1272 con `isolatedModules`).
- Los DTO de clase traen como `undefined` las propiedades no enviadas (`useDefineForClassFields`): filtrarlas antes de hacer *spread* (PATCH).
- Suites de integración aisladas: cada una borra lo que crea; nunca afirmar conteos absolutos de tablas que otra suite puede tocar.
- E2E en paralelo: crear datos con `uniqueUpc()`/`uniqueName()` (`e2e/support/products.ts`) y limpiar en `afterEach`; comparar la UI con la respuesta que recibió la página (`page.waitForResponse`), no con una consulta aparte.
- Locators de los Select: `getByRole('combobox', { name: 'Categoría', exact: true })` (sin `exact` también encuentra "Subcategoría"). Page objects en `e2e/pages/` (`ProductsPage`, `ProductFormPage`).

## Lecciones de HU-04
- Permisos en la UI con `<Can role="admin">` (`features/auth/components/can.tsx`) y `<Forbidden>` para las rutas de escritura; nunca props booleanas.
- `npm run test:e2e -- <args>` no llega a Playwright: para `--repeat-each`, `--grep` y similares usar `npx playwright test ... -c e2e`.
- Si el comportamiento de la API ya existe (lo hizo otra HU), su prueba no puede fallar primero: dejarlo anotado en "Uso de IA" en lugar de forzar una fase en rojo artificial.

## Lecciones de HU-E2
- Docker: `catalogo-upc/docker-compose.yml` incluye el compose de la raíz y agrega `api` en el perfil `api` (`npm run stack:up|stack:down|stack:health`). `stack:down` también apaga la BD; después de usarlo, `npm run db:up` antes de las pruebas.
- La API en Docker ocupa el puerto 3000: apagarla (`stack:down`) antes de correr Playwright, cuyo `webServer` levanta la API local.
- Toda dependencia inyectada con un token (`@Inject(TOKEN) opts: Tipo`) también necesita `import type` para el tipo.

## Lecciones de HU-E3
- Si la funcionalidad ya existe (la construyó otra HU), validar las pruebas nuevas con una **mutación**: quitar la línea clave, ver fallar la prueba y restaurar con `git checkout -- <archivo>` (comprobando antes con `git diff --quiet` que el archivo estaba limpio). Registrar la salida en la evidencia.

## Lecciones de HU-E1
- `npm run test:jest` corre todo Jest (unitarias de API y web + integración de la API); `npm run test:cov` da la cobertura de las unitarias.
- La cobertura global de la API en unitarias es baja por diseño (controllers y repositorios se prueban en integración): reportar la cobertura de los archivos de reglas.
- ESLint ya ignora variables omitidas con rest (`const { token: _t, ...rest } = body`).

## Lecciones de MEJ-01 (tabla de datos)
- Listado con TanStack Table **8.21.3** (no la v9). Componentes genéricos en `apps/web/src/components/data-table/`: `DataTablePagination` y `SortableHeader` (con `ariaSort`).
- La tabla pagina: en E2E, para encontrar una fila usar `ProductsPage.find(texto)` (filtra primero) y `expectTotal(n)` para el total; nunca contar todas las filas.
- Mejoras fuera del PDF se documentan como `docs/features/MEJ-NN-*.md` con su decisión en `docs/decisions.md`.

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
