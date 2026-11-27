# Análisis de la prueba técnica — Catálogo de Productos UPC

Fuente: `PruebaTecnica_Productos_UPC.pdf` (v1.0, 26-nov-2026, 11 páginas).
Este documento es la referencia para desarrollar las HU. Si algo de aquí no coincide con el PDF, manda el PDF.

> **Estructura acordada:** el material entregado (PDF, `data/`, `docker-compose.yml`, `README.md` original, `.env.example`) queda en la raíz del repo sin modificar; la única excepción es una sección "Solución" al final del README. Toda la solución vive en `catalogo-upc/`. `.claude/` queda en la raíz porque Claude Code solo detecta ahí las skills.
>
> **Desviación acordada:** el PDF exige una carpeta `ia/` (README, prompts/, planes/). En este proyecto **no se crea**: el uso de IA queda en `.claude/` (skills y orquestador `goes-feature`) y en `docs/`. Lo demás se sigue como dice el PDF.

---

## 1. Objetivo
Construir una aplicación full-stack que:
1. Cargue `data/productos.csv` a PostgreSQL.
2. Exponga una API para gestionar productos.
3. Ofrezca un Front donde usuarios autenticados consulten y administren productos.

Qué evalúa: entregar algo funcional en poco tiempo, con buenas prácticas, un historial de trabajo claro y uso consciente de la IA.

## 2. Reglas de tiempo
- Entrega **hasta las 10:00 p. m. hora de El Salvador (UTC-6)**. Los commits posteriores **no se consideran**.
- Lo obligatorio va primero (HU-01 a HU-04). **No se espera completar los extras.**
- Después de la entrega hay una **defensa técnica de 30 a 45 min**, con explicación de decisiones y un **cambio en vivo** sobre el código.

## 3. Prerrequisitos del entorno
| Requisito del PDF | Estado local | Acción |
|---|---|---|
| Git + repo **público** (GitHub/GitLab/Bitbucket) | Sin `git init` | Inicializar el repo y crear el remoto público |
| Node.js **20 LTS o 22 LTS** | Solo v24.21 instalada (no es lo que pide) | `nvm install 22`, fijarlo en `.nvmrc` y `engines` |
| npm o pnpm + Nest CLI (`npm i -g @nestjs/cli`) | npm ok | Usar `npx @nestjs/cli` o instalarlo globalmente |
| Docker Desktop / Compose v2 | ✅ Compose v5.6.0 | — |
| Puertos libres: 5432 (PG), **3000 (API)**, **3001 (Front)**, 8080 (Adminer) | ✅ los 4 libres | — |
| Cliente HTTP / SQL | Opcional | — |

**Archivos que se reciben:** PDF, `data/productos.csv`, `docker-compose.yml`, `.env.example`, `README.md`.
⚠️ **`.env.example` no está en la carpeta**, aunque el README lo menciona. Hay que crearlo (valores por defecto del compose: `POSTGRES_DB=productos_upc`, `POSTGRES_USER=prueba`, `POSTGRES_PASSWORD=prueba123`, `POSTGRES_PORT=5432`).

## 4. Stack obligatorio (si no se cumple, no se evalúa)
- Backend: Node.js + **NestJS**.
- Frontend: React + **Next.js**.
- BD: **PostgreSQL** con el `docker-compose.yml` entregado (se puede copiar y extender).
- ORM libre (elegido: **Prisma**). Se recomienda TypeScript (elegido: TypeScript strict).
- Decisión propia: UI con **shadcn/ui**.

## 5. Datos de entrada
CSV en UTF-8, separado por comas, con encabezado:

| Columna | Tipo | Nota |
|---|---|---|
| Id | Entero | Id en el archivo de origen |
| UpcDescription | Texto | Nombre del producto (API: `upcDescription`) |
| UpcCode | Texto numérico de 12 dígitos | **Único** en el catálogo |
| CategoryCode | Texto | |
| SubCategoryCode | Texto | Pertenece a la Categoría |
| DateAdded / UpdatedDate | Fecha UTC ISO 8601 | `YYYY-MM-DDTHH:mm:ssZ` |
| AddedBy / ModifiedBy | Texto | Auditoría |

- La API **recibe y devuelve** fechas en ese mismo formato.
- El CSV tiene **datos sucios** (detalle en `.claude/skills/goes-feature/references/spec-traps.md`): UPC duplicados, inválidos (11 dígitos, `4.24E+11`, letra O, espacios), una fila con 10 columnas, campos vacíos, categoría en minúsculas, una subcategoría en dos categorías y una fecha no ISO.

## 6. Modelo de datos
Categoría 1—N SubCategoría 1—N Producto. Producto: `upcCode` (único), `upcDescription`, subcategoría y auditoría. El diseño físico (tablas, llaves, índices) lo decide el candidato.

## 7. Alcance
| Dentro | Fuera |
|---|---|
| Carga inicial del CSV (crea categorías, subcategorías y productos) | CRUD de Categorías |
| CRUD de Productos (API y Front) | CRUD de SubCategorías |
| Consulta de solo lectura de categorías y subcategorías para los formularios | Gestión de usuarios y roles desde el Front |
| Autenticación JWT | |
| Roles admin y manager | |

## 8. Reglas de negocio
1. `UpcCode`, `CategoryCode` y `SubCategoryCode` son **obligatorios** al crear y al editar.
2. `UpcCode` es **único** en todo el catálogo.
3. La subcategoría debe **pertenecer** a la categoría indicada.
4. La carga se puede ejecutar **varias veces sin duplicar** información.
5. El CSV es la fuente oficial: la carga debe **incluir todas sus filas**.

## 9. Autenticación y autorización
- `GET /auth/login?username=&password=` → `{ accessToken }`.
- JWT **HS256** con el **rol** en el payload. **No expira.**
- El Front envía `JWT_SECRET` en el header **`X-Jwt-Secret`** en **todas** las peticiones, incluido el login. La API firma y valida con ese secreto.
- El token se guarda en **`localStorage`**.
- Productos y categorías sin token o con token inválido → **401**.
- Token: en GET va en `Authorization: Bearer`. En crear/editar/eliminar va **en el body** (campo `token`) junto con los datos del producto.
- Roles: **admin** consulta, crea, edita y elimina. **manager** solo GET; si intenta escribir → **403**.
- La carga crea los usuarios. La contraseña tiene que poder **leerse desde la BD** (lo pide soporte):

| Usuario | Contraseña | Rol |
|---|---|---|
| admin@prueba.local | Admin123! | admin |
| manager@prueba.local | Manager123! | manager |

- `JWT_SECRET` en la configuración del Front (ej. `NEXT_PUBLIC_JWT_SECRET`).
- La API acepta peticiones de **cualquier origen** (CORS).

## 10. Historias de usuario

### HU-01 · Estructura del catálogo y carga inicial (Must)
| CA | Entonces |
|---|---|
| 1 | Desde una Categoría se ven sus SubCategorías; desde una SubCategoría se ven sus productos y su Categoría |
| 2 | Un producto pertenece a una sola SubCategoría |
| 3 | Se cargan **todas** las filas del CSV tal como vienen |
| 4 | Al terminar, resumen con la cantidad de categorías, subcategorías y productos cargados |
| 5 | Ejecutarla de nuevo no duplica |
| 6 | Al terminar existen admin y manager listos para iniciar sesión |

**DoD:** modelo reproducible (migraciones), carga con un **comando documentado en el README**, relaciones respetadas en la BD.
**Notas:** UpcCode **numérico** (12 dígitos); mecanismo de carga libre. Si se hace como endpoint, **sin token**.

### HU-02 · Gestión de productos (CRUD) (Must)
| CA | Entonces |
|---|---|
| 1 | Tabla con **todos** los productos: UpcDescription, UpcCode, Categoría, SubCategoría, fecha de alta y de modificación |
| 2 | El detalle muestra toda la información |
| 3 | Id inexistente al consultar, editar o eliminar → mensaje claro, **404** |
| 4 | Sin upcCode, categoryCode o subCategoryCode no se guarda; se indica el campo (**Front y API, 400**) |
| 5 | UPC repetido → no se guarda y se informa. **El Front descarga el listado completo y valida antes de enviar** |
| 6 | Categoría y SubCategoría se eligen de listas; la SubCategoría debe pertenecer a la Categoría |
| 7 | Al guardar, el form envía DateAdded, AddedBy, UpdatedDate y ModifiedBy tal como se ven en pantalla; confirmación y listado actualizado |
| 8 | Eliminar pide confirmación y el producto desaparece del listado |
| 9 | Crear, editar y eliminar llevan el **token en el body** (`token`) |
| 10 | Error inesperado → la respuesta incluye el **mensaje técnico completo** con el detalle |

**DoD:** endpoints protegidos por HU-03 y HU-04; pantallas de listado, formulario (crear/editar) y eliminación; fechas en ISO UTC.

### HU-03 · Autenticación (Must)
| CA | Entonces |
|---|---|
| 1 | Credenciales válidas → `{ accessToken }` HS256 firmado con el secreto del header, con el rol |
| 2 | Credenciales inválidas → **401** indicando si **el usuario no existe** o si **la contraseña es incorrecta** |
| 3 | Productos o categorías sin token o con token inválido → **401** |
| 4 | Login en el Front → token en localStorage; el Front manda token y `X-Jwt-Secret` en cada petición |
| 5 | Manager crea, edita o elimina → **403** |
| 6 | Logout → se descarta el token y se vuelve al login |

**DoD:** login con la URL indicada, token sin expiración, pantallas de login y logout.

### HU-04 · Consulta de productos, rol manager (Must)
| CA | Entonces |
|---|---|
| 1 | El manager ve el listado con las mismas columnas |
| 2 | El manager ve el detalle |
| 3 | El manager **no ve** las opciones de crear, editar ni eliminar |
| 4 | Manager directo a la API para escribir → **403** |

**DoD:** permisos aplicados **en la API**, no solo en el Front. El manager usa los mismos GET que el admin.

### Extras (en este orden, solo con lo obligatorio completo)
- **HU-E1 Pruebas automatizadas:** Jest con un comando documentado. Cubrir **mínimo** campos obligatorios, UPC único, login y permisos por rol.
- **HU-E2 Monitoreo de salud:** `/health` con el estado de la API y de la conexión a la BD, **usado como healthcheck en docker-compose**.
- **HU-E3 Selección dependiente:** al cambiar la Categoría se recargan las SubCategorías y se limpia la selección anterior.

## 11. Endpoints esperados (mínimo; se pueden agregar)
| Método | Ruta | Token | Rol |
|---|---|---|---|
| GET | `/auth/login?username=@username&password=@password` | No | — |
| GET | `/products` | Sí | admin, manager |
| GET | `/products/:id` | Sí | admin, manager |
| POST | `/products` | Sí | admin |
| PUT / PATCH | `/products/:id` | Sí | admin |
| GET | `/products/:id/delete` (se usa desde un enlace de la tabla) | Sí | admin |
| GET | `/categories` | Sí | admin, manager |
| GET | `/categories/:categoryCode/subcategories` | Sí | admin, manager |
| POST | `/load` (si la carga es un endpoint) | No | — |

Todas las peticiones llevan `X-Jwt-Secret`. En GET el token va en `Authorization: Bearer`; en crear, editar y eliminar va en el body (`token`).

## 12. Entregables
1. **Repositorio público** en GitHub, GitLab o Bitbucket, accesible sin invitación. El enlace se envía **antes de las 10:00 p. m.**
2. **Historial de commits:**
   - Trabajo **incremental**. **No se acepta un único commit** con todo el código.
   - Mensajes claros con **Conventional Commits**, por ejemplo:
     ```
     feat(products): crear endpoint POST /products con validación de campos obligatorios
     feat(auth): agregar login con JWT HS256
     fix(front): mostrar error cuando el UpcCode ya existe
     ```
3. ~~Carpeta `ia/`~~. **Reemplazada por `.claude/`** (decisión del equipo, ver nota al inicio).
4. **README.md del proyecto** con:
   - Pasos para levantar la BD, la API y el Front.
   - Cómo ejecutar la carga inicial.
   - Variables de entorno: **el `.env` se incluye en el repo** para que el evaluador levante todo sin configurar nada.
   - Credenciales de prueba y un ejemplo de login.
   - Sección breve de **Supuestos y decisiones**.

## 13. Criterios de evaluación
| Criterio | Peso | Qué significa para nosotros |
|---|---|---|
| Funcionalidad obligatoria (carga, CRUD, login JWT, Front) | **30%** | HU-01 a HU-04 completas antes de cualquier extra |
| Historial de commits y claridad de mensajes | **15%** | Commit por cada paso lógico, en Conventional Commits, desde el primer minuto |
| Uso de IA documentado | **15%** | Lo cubren `.claude/` (skills, orquestador) y `docs/` (specs por HU, decisiones). Riesgo: ver §16 |
| Calidad de código y arquitectura NestJS y Next.js | **15%** | Módulos, DI, DTOs, guards, filtros; front por features con shadcn |
| Validaciones y manejo de errores | **10%** | 400/401/403/404/409 consistentes; validación en Front **y** API |
| README y facilidad para levantar | **5%** | Pocos comandos, `.env` incluido, funciona en limpio |
| Extras HU-E1 a HU-E3 | **10%** | E1 sale casi gratis por TDD; E2 y E3 son cortos |

## 14. Defensa técnica
- Hay que poder explicar cada decisión, sobre todo los conflictos del enunciado (`spec-traps.md`, `docs/decisions.md`).
- **Cambio en vivo:** código modular y con pruebas, para modificarlo rápido y con confianza (ej. agregar un campo o una regla de validación).

## 15. Orden de trabajo propuesto
1. **Bootstrap:** `git init`, `.nvmrc` (22), `.env.example` + `.env`, monorepo (api, web, e2e), remoto público. Commits pequeños.
2. **HU-01:** esquema Prisma, migraciones, carga idempotente, usuarios sembrados.
3. **HU-03:** login, guard JWT, guard de roles, pantalla de login y logout. Va antes que HU-02 porque el CRUD depende de la autenticación.
4. **HU-02:** API CRUD y luego las pantallas.
5. **HU-04:** pruebas de permisos del manager en API y UI (sale casi sola tras HU-02/03).
6. **HU-E2**, **HU-E3**, y **HU-E1** consolidando la suite y su comando.
7. **Cierre:** README completo, revisión en limpio (`docker compose down -v` → seguir el README desde cero), push final **con margen antes de las 10:00 p. m.**

## 16. Ambigüedades y riesgos
| # | Tema | Duda / riesgo | Propuesta |
|---|---|---|---|
| A-1 | Fecha de entrega | El PDF tiene fecha 26-nov-2026 y hoy es 27-nov-2026 | Confirmar el día y la hora de corte exactos |
| A-2 | Carpeta `ia/` omitida | El PDF la marca **obligatoria** y pesa 15%. El evaluador puede buscarla | Que el README tenga una sección "Uso de IA" que apunte a `.claude/` y `docs/` |
| A-3 | "Todas las filas tal como vienen" vs. UPC único y obligatorios | El CSV trae filas que violan las reglas | Staging con todas las filas y catálogo solo con las válidas, con resumen de rechazadas (T-00) |
| A-4 | UPC numérico | Un numérico pierde los ceros a la izquierda | `BIGINT` + salida con `padStart(12,'0')` (T-01) |
| A-5 | `GET /products/:id/delete` con token en el body | Un GET no lleva body | Aceptar el token por `Authorization` en esa ruta y documentarlo (T-07) |
| A-6 | UPC duplicado | El PDF no fija el código HTTP | 409 Conflict |
| A-7 | El front envía la auditoría | Se puede falsear | Validar formato y contrastar con el usuario del token (T-09) |
| A-8 | Contraseñas legibles | Antipatrón de seguridad | Cifrado reversible o texto plano documentado (T-02) |
| A-9 | Error 500 con detalle técnico | Expone internals | Controlarlo con una variable de entorno, activa en el `.env` de la prueba (T-06) |
| A-10 | PUT vs PATCH | El PDF acepta ambos | Exponer los dos; el Front usa PUT con el objeto completo |
