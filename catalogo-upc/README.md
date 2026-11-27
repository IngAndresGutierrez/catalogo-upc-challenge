# Catálogo de Productos UPC

Aplicación full-stack que carga `data/productos.csv` a PostgreSQL, expone una API para gestionar productos y ofrece un Front para consultarlos y administrarlos.

| Capa | Tecnología | Puerto |
|---|---|---|
| API | Node.js 22 + NestJS 11 + Prisma 7 | 3000 |
| Front | Next.js + React + shadcn/ui | 3001 |
| BD | PostgreSQL 16 (`docker-compose.yml` entregado) | 5432 |

Enunciado completo: [`../PruebaTecnica_Productos_UPC.pdf`](../PruebaTecnica_Productos_UPC.pdf). Análisis de requisitos: [`docs/analisis-prueba.md`](docs/analisis-prueba.md).

## Requisitos
- Node.js **22 LTS** (`nvm use` toma la versión de `.nvmrc`)
- Docker Desktop o Docker Engine con Compose v2
- Puertos libres: 5432, 3000, 3001 (8080 si se usa Adminer)

## Puesta en marcha

Los archivos `.env` están versionados a propósito: no hay que configurar nada.
- `../.env`: variables de PostgreSQL que lee el `docker-compose.yml` entregado (en la raíz).
- `.env` (en esta carpeta): variables de la API y del Front.

Todos los comandos se ejecutan desde `catalogo-upc/`:

```bash
nvm use                 # Node 22
npm install             # instala los workspaces y genera el cliente de Prisma
npm run db:setup        # levanta PostgreSQL, aplica migraciones y ejecuta la carga inicial
npm run dev:api         # API en http://localhost:3000   (terminal 1)
npm run dev:web         # Front en http://localhost:3001 (terminal 2)
```

Abre http://localhost:3001 e inicia sesión con alguna de las [credenciales de prueba](#credenciales-de-prueba).

`db:setup` equivale a ejecutar estos pasos por separado:

```bash
npm run db:up           # docker compose -f ../docker-compose.yml up -d --wait (espera a que la BD esté healthy)
npm run db:migrate      # prisma migrate deploy
npm run db:load         # carga inicial del CSV
```

### Carga inicial

Hay dos formas de ejecutarla, ambas idempotentes (volver a ejecutarla no duplica):

```bash
npm run db:load                              # comando
curl -X POST http://localhost:3000/load      # endpoint, sin token
```

Las dos devuelven un resumen:

```json
{
  "file": "productos.csv",
  "totalRows": 120,
  "rows": { "loaded": 108, "normalized": 6, "rejected": 6 },
  "catalog": { "categories": 5, "subcategories": 17, "products": 114 },
  "users": ["admin@prueba.local", "manager@prueba.local"],
  "normalized": [{ "line": 45, "reasons": ["UpcCode \"32871O122691\" corregido a \"328710122691\" ..."] }],
  "rejected": [{ "line": 39, "reasons": ["UpcCode \"4.24E+11\" está en notación científica ..."] }]
}
```

Todas las filas del CSV quedan guardadas tal como vienen en la tabla `product_import_rows`, con su estado y el motivo. En el Front se consultan en **Carga inicial** (`/load-report`): resumen, filtro por estado (cargadas, normalizadas, rechazadas), motivo y línea original de cada fila. Ver [D-01](docs/decisions.md#d-01--carga-del-csv-staging--normalización-t-00).

### API en Docker con healthcheck (opcional)

`docker-compose.yml` de esta carpeta incluye el compose entregado, sin modificarlo, y agrega la API en el perfil `api`. La API se construye con `apps/api/Dockerfile`, aplica las migraciones al arrancar y su healthcheck consulta `GET /health`.

```bash
npm run stack:up        # construye y levanta BD + API; espera a que ambas estén healthy
npm run stack:health    # healthy | unhealthy | starting
curl http://localhost:3000/health
npm run stack:down      # apaga la API y también la BD (están en el mismo proyecto de compose)
```

La API de Docker usa el puerto 3000: detén `npm run dev:api` antes, o usa otro puerto con `API_DOCKER_PORT=3100 npm run stack:up`. Si la BD deja de responder, `/health` devuelve 503 y el contenedor pasa a `unhealthy`.

### Reiniciar desde cero

```bash
docker compose -f ../docker-compose.yml down -v && npm run db:setup
```

### Adminer (opcional)

```bash
docker compose -f ../docker-compose.yml --profile tools up -d    # http://localhost:8080 · servidor db · prueba / prueba123 · productos_upc
```

## Credenciales de prueba

| Usuario | Contraseña | Rol | Permisos |
|---|---|---|---|
| admin@prueba.local | Admin123! | admin | Consultar, crear, editar y eliminar |
| manager@prueba.local | Manager123! | manager | Solo consultar |

Ejemplo de login contra la API. Todas las peticiones llevan el header `X-Jwt-Secret` ([D-08](docs/decisions.md)):

```bash
curl -s -H "X-Jwt-Secret: goes-challenge-jwt-secret" \
  "http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!"
# → { "accessToken": "eyJhbGciOiJIUzI1NiIs..." }

TOKEN=...   # el accessToken anterior
curl -s -H "X-Jwt-Secret: goes-challenge-jwt-secret" -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/categories
```

En las lecturas (GET) el token va en `Authorization: Bearer`; en crear, editar y eliminar, en el body (campo `token`), como pide el PDF ([D-09](docs/decisions.md)).

Soporte puede consultar la contraseña de un usuario que la olvidó:

```bash
npm run support:password -- admin@prueba.local
```

## API

Todas las peticiones llevan `X-Jwt-Secret`. En los GET el token va en `Authorization: Bearer`; en crear, editar y eliminar, en el body (campo `token`). Las fechas se envían y se reciben en UTC ISO 8601 (`2026-01-15T14:30:00Z`). El UPC se expone siempre con 12 dígitos.

| Método | Ruta | Rol | Respuestas |
|---|---|---|---|
| GET | `/auth/login?username=&password=` | público | 200 `{ accessToken }` · 401 |
| POST | `/load` | público, sin `X-Jwt-Secret` | 200 resumen de la carga |
| GET | `/load/report` | admin, manager | 200 resumen y las 120 filas del CSV con estado y motivo |
| GET | `/health` | público, sin `X-Jwt-Secret` | 200 si la API y la BD están arriba · 503 si la BD no responde |
| GET | `/categories` | admin, manager | 200 |
| GET | `/categories/:categoryCode/subcategories` | admin, manager | 200 · 404 |
| GET | `/products` | admin, manager | 200 (todos los productos) |
| GET | `/products/:id` | admin, manager | 200 · 404 |
| POST | `/products` | admin | 201 · 400 · 409 (UPC duplicado) |
| PUT / PATCH | `/products/:id` | admin | 200 · 400 · 404 · 409 |
| DELETE | `/products/:id` | admin | 204 · 404 |
| GET | `/products/:id/delete` | admin | 204 · 404 (contrato del PDF, token Bearer) |

Los errores siempre tienen la forma `{ statusCode, error, message, path, timestamp }`; los 400 y 409 traen además `fields` con el mensaje de cada campo, y los 500 traen `detail` con el detalle técnico si `EXPOSE_ERROR_DETAILS=true`.

Ejemplo de alta (como admin):

```bash
curl -s -X POST http://localhost:3000/products \
  -H "X-Jwt-Secret: goes-challenge-jwt-secret" -H "Content-Type: application/json" \
  -d '{ "token": "'$TOKEN'", "upcCode": "900000000001", "upcDescription": "Jugo de mango 1L",
        "categoryCode": "BEB", "subcategoryCode": "BEB-JUG",
        "dateAdded": "2026-11-27T10:00:00Z", "updatedDate": "2026-11-27T10:00:00Z",
        "addedBy": "admin@prueba.local", "modifiedBy": "admin@prueba.local" }'
```

## Variables de entorno (`catalogo-upc/.env`)

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión de la API |
| `DATABASE_URL_TEST` | BD aislada para las pruebas de integración (se recrea en cada ejecución) |
| `CSV_PATH` | Ruta del CSV entregado (`../data/productos.csv` desde aquí), relativa a `apps/api` |
| `PASSWORD_ENCRYPTION_KEY` | Clave AES-256-GCM para cifrar las contraseñas ([D-02](docs/decisions.md)) |
| `EXPOSE_ERROR_DETAILS` | Incluir el detalle técnico en los errores 500 |
| `JWT_SECRET` | Secreto HS256 de la API; debe coincidir con `NEXT_PUBLIC_JWT_SECRET` ([D-08](docs/decisions.md)) |
| `API_PORT` / `WEB_PORT` | Puertos de la API y del Front |
| `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_JWT_SECRET` | Configuración del Front |

## Pruebas

Todas las pruebas Jest (HU-E1) se corren con un solo comando. Las de integración necesitan la BD arriba (`npm run db:up`):

```bash
npm run test:jest              # todas las pruebas Jest: unitarias de API y Front + integración de la API
npm run test:cov               # cobertura de las unitarias (API y Front)
```

Cobertura mínima que pide HU-E1 y dónde está:

| Área | Pruebas |
|---|---|
| Campos obligatorios | `apps/api/src/products/dto/create-product.dto.spec.ts` (sin BD), `apps/web/.../product-form.test.tsx`, `apps/api/test/products.e2e-spec.ts` |
| UPC único | `apps/api/src/products/products.service.spec.ts`, `apps/web/src/features/products/upc-availability.test.ts`, `apps/api/test/products.e2e-spec.ts` |
| Login | `apps/api/src/auth/auth.service.spec.ts`, `apps/api/src/auth/guards/*.spec.ts`, `apps/web/src/features/auth/**/*.test.ts(x)`, `apps/api/test/auth.e2e-spec.ts` |
| Permisos por rol | `apps/api/src/auth/guards/roles.guard.spec.ts`, `apps/web/.../can.test.tsx`, `apps/api/test/manager.e2e-spec.ts` |

Detalle por comando:

```bash
npm run test                   # unitarias (Jest): API y Front
npm run test:e2e -w apps/api   # integración de la API contra PostgreSQL (BD productos_upc_test)
npm run test:e2e               # E2E con Playwright (levanta la API y el Front si no están corriendo)
npx playwright test --grep @hu-02 -c e2e   # E2E de una sola historia (@hu-02, @hu-03, @hu-04, @hu-e2, @hu-e3, @mej-01, @mej-02)
npx playwright test --repeat-each=3 -c e2e # detectar pruebas inestables
npm run report -w e2e          # reporte HTML del último run
npm run lint && npm run typecheck
```

Antes de las E2E hay que tener la BD arriba (`npm run db:up`); la suite ejecuta la carga inicial por su cuenta. La primera vez hay que instalar el navegador con `npx playwright install chromium`.

Cada prueba lleva en su nombre el criterio de aceptación que cubre (ej. `HU-01 CA-5: ...`). La trazabilidad completa está en [`docs/features/`](docs/features).

## Estructura

```
../                       raíz: material entregado (PDF, data/, docker-compose.yml, .env.example) y .claude/
catalogo-upc/             esta carpeta: toda la solución
docker-compose.yml        incluye el compose entregado y agrega la API (perfil api)
apps/api/                 NestJS
  Dockerfile              imagen multi-stage de la API
  prisma/                 esquema y migraciones
  src/auth/               login, guards (X-Jwt-Secret, token, roles) y decoradores
  src/categories/         consulta de categorías y subcategorías (solo lectura)
  src/products/           CRUD de productos (controller, servicio con reglas, repositorio, DTOs)
  src/load/               carga inicial (lector CSV, plan de importación, persistencia)
  src/health/             GET /health (estado de la API y de la BD)
  src/common/             UPC, cifrado, formato de errores
  src/cli/                comandos (db:load, support:password)
  test/                   pruebas de integración
apps/web/                 Next.js 16 + shadcn/ui
  src/app/                rutas: (auth)/login y (protected)/products (listado, new, [id], [id]/edit) y load-report
  src/features/           auth, categories, products y load-report (api con TanStack Query, componentes, esquemas)
  src/lib/                cliente HTTP y configuración
  src/components/         shadcn/ui, data-table (paginación, orden), AppShell y código de barras UPC-A
e2e/                      Playwright: tests/, pages/ (page objects), support/
docs/
  analisis-prueba.md      análisis del enunciado
  decisions.md            supuestos y decisiones
  features/HU-XX.md       spec, trazabilidad y evidencia por historia
../.claude/skills/        skills de IA y orquestador goes-feature (en la raíz, donde Claude Code las detecta)
```

## Supuestos y decisiones

Resumen. El detalle, con el contexto y la alternativa en producción, está en [`docs/decisions.md`](docs/decisions.md).

- **D-01 · Carga del CSV:** todas las filas se guardan en staging. Al catálogo pasan solo las válidas o corregibles, por ejemplo UPC con letra `O` o con el cero inicial perdido, validados con el dígito verificador UPC-A. Se rechazan 6 filas con su motivo: duplicados, notación científica, subcategoría que no pertenece a la categoría y subcategoría vacía.
- **D-02 · Contraseñas:** el PDF exige que soporte pueda leerlas. Se guardan cifradas con AES-256-GCM, no en texto plano. En producción se usaría un hash (argon2id).
- **D-03 · Carga:** un mismo servicio expuesto como comando y como endpoint `POST /load` sin token.
- **D-04 · UpcCode:** se guarda como `BIGINT` (numérico, como pide el PDF) y se expone siempre con 12 dígitos para no perder los ceros a la izquierda.
- **D-05 · Prisma 7.10 estable:** Prisma 8 todavía es release candidate.
- **D-06 · Ids:** enteros autoincrementales.
- **D-07 · Node 22 LTS.**
- **D-08 · X-Jwt-Secret:** el Front lo envía en todas las peticiones, como pide el PDF, y la API exige que coincida con su propio `JWT_SECRET`. Así nadie puede fabricar un token con un secreto inventado.
- **D-09 · Ubicación del token:** Bearer en las lecturas y `body.token` en las escrituras. Fuera de eso → 401.
- **D-10 · Requisitos de autenticación cumplidos tal cual, con su riesgo documentado:** credenciales en la URL, mensajes que distinguen usuario inexistente de contraseña incorrecta, y token sin expiración.
- **D-11 · Formato único de errores** (`statusCode`, `error`, `message`, `path`, `timestamp` y `fields` en las validaciones).
- **D-12 · `@nestjs/jwt` 11:** la v12 es ESM puro.
- **D-14 · Eliminar:** se exponen `GET /products/:id/delete` (contrato del PDF) y `DELETE /products/:id`. El Front usa un botón con confirmación que llama a `DELETE`, nunca un enlace (los enlaces se precargan).
- **D-15 · Auditoría:** el formulario muestra y envía `dateAdded`, `addedBy`, `updatedDate` y `modifiedBy`. La API comprueba que el autor sea el usuario de la sesión y que el alta no cambie al editar.
- **D-16 · UPC duplicado → 409:** el Front revisa el listado completo antes de enviar; la restricción `UNIQUE` de la BD es la garantía final.
- **D-17 · PUT y PATCH:** PUT reemplaza el producto completo; PATCH actualiza solo lo enviado.
- **D-18 · Sin paginación:** se devuelven todos los productos y el Front filtra en el cliente.
- **D-19 · Permisos en la UI:** el manager no ve crear, editar ni eliminar, y si entra por URL ve un aviso. La autorización real la hace la API (403).
- **D-20 · Compose de la solución:** incluye el compose entregado y agrega la API con healthcheck en un perfil opcional (`npm run stack:up`).
- **D-21 · `/health` público:** sin token ni `X-Jwt-Secret`; responde 503 si la BD no contesta en 2 s.
- **D-22 · Tabla paginada en el Front:** la API sigue devolviendo todos los productos (contrato del PDF). La tabla pagina de 10, 20 o 50 filas, ordena por columna y filtra por texto o categoría en el navegador.
- **D-23 · Reporte de la carga:** `GET /load/report` y la pantalla *Carga inicial* muestran qué pasó con cada fila del CSV, a partir del staging de D-01.
- **D-13 · Sesión en el navegador:** las rutas protegidas muestran un esqueleto hasta leer `localStorage`; la validación "instant" de Next 16 solo se aplica a los segmentos que la declaran.

## Uso de IA

El desarrollo se hizo con Claude Code. En lugar de la carpeta `ia/`, el uso de IA queda documentado en:
- [`../.claude/skills/`](../.claude/skills) (en la raíz, donde Claude Code las detecta): skills del stack instaladas desde skills.sh, más el orquestador propio `goes-feature`, que convierte cada historia de usuario en spec, pruebas y código.
- [`docs/features/`](docs/features): por cada HU, el prompt, el plan, la trazabilidad y qué se aceptó, modificó o descartó de lo que generó la IA.
