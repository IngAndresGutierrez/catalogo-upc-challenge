# Supuestos y decisiones

Registro de decisiones técnicas. Cada entrada enlaza la trampa o conflicto del enunciado que la origina (`.claude/skills/goes-feature/references/spec-traps.md`).

## D-01 · Carga del CSV: staging + normalización (T-00)
- **Contexto:** el PDF pide cargar "todas las filas tal como vienen" y además exige UPC único y campos obligatorios. El CSV trae 120 filas con duplicados, UPC inválidos, campos vacíos, una fila con 10 columnas y una fecha no ISO.
- **Decisión:** cada fila cruda se guarda en `product_import_rows` con su número de línea, el texto original, el estado (`LOADED`, `NORMALIZED`, `REJECTED`) y los motivos. Así no se pierde ningún registro. Al catálogo pasan solo las filas válidas o normalizables:

  | Caso | Tratamiento |
  |---|---|
  | Espacios alrededor de los campos | trim → `NORMALIZED` |
  | Códigos en minúsculas (`lac`, `lac-yog`) | mayúsculas → `NORMALIZED` |
  | Fila con 10 columnas (coma sin comillas en la descripción) | se unen las columnas 2 y 3 si con eso el UPC queda válido → `NORMALIZED` |
  | UPC con letra `O` en vez de `0` | se reemplaza solo si el dígito verificador UPC-A resultante es válido → `NORMALIZED` |
  | UPC de 11 dígitos (cero a la izquierda perdido por Excel) | se completa con `0` solo si el dígito verificador resultante es válido → `NORMALIZED` |
  | UPC en notación científica (`4.24E+11`) | se perdió precisión, no se puede recuperar → `REJECTED` |
  | Fecha `dd/MM/yyyy HH:mm` | se interpreta como UTC → `NORMALIZED` |
  | CategoryCode vacío y la subcategoría pertenece a una sola categoría | se infiere la categoría → `NORMALIZED` |
  | SubCategoryCode vacío | obligatorio, no se puede inferir → `REJECTED` |
  | Subcategoría que contradice la categoría (`BEB` + `LAC-LEC`) | regla de negocio 3, no se sabe cuál dato es el erróneo → `REJECTED` |
  | UPC repetido | gana la fila con `UpdatedDate` más reciente (si empatan, la primera); las demás → `REJECTED` |
  | UpcDescription vacía | no es obligatoria según el PDF → se carga con advertencia |

- **Pertenencia de las subcategorías:** cada subcategoría se asigna a la categoría que más filas válidas le dan (`LAC-LEC` → `LAC`).
- **Idempotencia:** `upsert` por clave natural (código de categoría, código de subcategoría, UPC, número de línea, usuario) dentro de una transacción con `pg_advisory_xact_lock`, para que dos cargas simultáneas no choquen. Volver a cargar sincroniza los productos con el CSV, que es la fuente oficial.
- **Alternativa en producción:** el mismo staging con una pantalla de revisión de rechazados.
- **HU:** HU-01.

## D-02 · Contraseñas con cifrado reversible (T-02)
- **Contexto:** el PDF pide que soporte pueda leer la contraseña de un usuario desde la BD.
- **Decisión:** se usa AES-256-GCM con IV aleatorio y la clave en `PASSWORD_ENCRYPTION_KEY`. La BD guarda `iv:authTag:ciphertext`, nunca el texto plano. Soporte la lee con `npm run support:password -- <usuario>`.
- **Alternativa en producción:** hash con argon2id y un flujo de reseteo; nadie debería poder leer una contraseña.
- **HU:** HU-01, HU-03.

## D-03 · Mecanismo de carga: comando + endpoint
- **Decisión:** un único `LoadService` expuesto como `npm run db:load` (comando documentado) y como `POST /load` sin token (lo permite el PDF). Playwright usa el endpoint para preparar datos.
- **HU:** HU-01.

## D-04 · UpcCode como BIGINT (T-01)
- **Contexto:** el PDF pide guardar el UPC como numérico para que ocupe menos y se busque más rápido.
- **Decisión:** columna `BIGINT` con `UNIQUE` y `CHECK (upc_code BETWEEN 0 AND 999999999999)`. La API lo expone siempre como un string de 12 dígitos (`padStart(12, '0')`), así no se pierden los ceros a la izquierda (`010433218194`). La validación de entrada es `^\d{12}$`. El dígito verificador **no** se exige en el CRUD (el PDF solo pide 12 dígitos); solo se usa en la carga para validar correcciones.
- **HU:** HU-01, HU-02.

## D-05 · Prisma 7 estable en lugar de Prisma 8
- **Contexto:** el `latest` de npm es `8.0.0-rc.36` (release candidate).
- **Decisión:** se fija Prisma **7.10.1**, la última versión estable, con `@prisma/adapter-pg`. En una prueba con plazo, la estabilidad pesa más que lo nuevo.

## D-06 · Ids enteros autoincrementales
- **Decisión:** las tablas usan `INT` autoincremental como PK, para no lidiar con `BigInt` en JSON en las rutas `/products/:id`. El volumen del catálogo no se acerca al límite. El UPC (clave de negocio) sí es `BIGINT`.

## D-07 · Node 22 LTS
- El PDF pide Node 20 o 22 LTS. Se fija 22 en `.nvmrc` y en `engines`.

## D-08 · X-Jwt-Secret debe coincidir con el secreto de la API (T-03)
- **Contexto:** el PDF dice que el Front envía `JWT_SECRET` en `X-Jwt-Secret` y que la API firma y valida con el secreto que recibe. Tomado al pie de la letra, cualquiera puede fabricar un token de admin: firma un JWT con su propio secreto y lo envía en el header.
- **Decisión:** la API tiene también `JWT_SECRET` en su `.env`. Un guard global exige el header en todas las peticiones (incluido el login) y lo compara en tiempo constante con su secreto. Si falta o no coincide → 401. Se cumple el contrato (el Front lo envía y la API firma y valida con él) y no se pueden fabricar tokens. Se fija `algorithms: ['HS256']` al verificar.
- **Exentos del header:** `POST /load` y `GET /health`, que el PDF pide accesibles sin token para facilitar la instalación.
- **Alternativa en producción:** el secreto nunca sale del servidor (no `NEXT_PUBLIC_`) y los tokens expiran, con refresh token.
- **HU:** HU-03.

## D-09 · Token estricto según el método (T-08)
- **Decisión:** en las lecturas (GET) el token va solo en `Authorization: Bearer`; en las escrituras (POST/PUT/PATCH/DELETE), solo en `body.token`. Si no está donde corresponde → 401. El guard elimina `token` del body antes de la validación, así los DTO no lo conocen y no se persiste. `GET /products/:id/delete` es un GET, así que usa Bearer (T-07 se resuelve en HU-02).
- **HU:** HU-03, HU-02.

## D-10 · Requisitos de autenticación cumplidos tal cual, con riesgo documentado (T-04, T-05)
- **Credenciales en la query** (`GET /auth/login?username&password`): se implementa como pide el PDF. La API no registra la URL de las peticiones, así que las credenciales no quedan en los logs. En producción: `POST` con body.
- **Mensajes que distinguen "usuario no existe" de "contraseña incorrecta"** (HU-03 CA-2): se implementa. Esto permite enumerar usuarios. En producción: mensaje genérico y rate limiting.
- **Token sin expiración:** se implementa (DoD de HU-03). En producción: expiración corta y refresh token.
- **Username sin distinguir mayúsculas:** se normaliza a minúsculas (coincide con el CHECK de la tabla `users`).

## D-11 · Formato único de errores
- **Decisión:** un `ExceptionFilter` global responde siempre `{ statusCode, error, message, path, timestamp }`, más `fields` en los 400 de validación (`{ campo: mensaje }`) para que el Front marque cada campo. El detalle técnico de los 500 se controla con `EXPOSE_ERROR_DETAILS` (HU-02 CA-10).

## D-12 · Versiones de librerías Nest compatibles con CJS
- `@nestjs/jwt` se fija en **11.0.2**: la v12 es ESM puro, igual que `@nestjs/config@12` (D-05).

## D-13 · Sesión en el navegador y validación de "instant navigation" de Next 16
- **Contexto:** el PDF exige guardar el token en `localStorage`, que el servidor no puede leer. Next 16 (con `cacheComponents`) valida en desarrollo que cada página pueda prerenderizarse para navegar al instante.
- **Decisión:** las rutas protegidas usan un `SessionGate` que en el servidor y durante la hidratación muestra un esqueleto y, ya en el navegador, decide entre el contenido y `/login` (`useSyncExternalStore`, sin errores de hidratación). Se configura `experimental.instantInsights.validationLevel: "manual-warning"`: solo se validan los segmentos que declaran `instant`, como el login (`instant = true`).
- **Descartado:** `use(browser())` en el layout protegido. La guía de Next lo reserva para cuando el primer render del navegador no puede coincidir con el del servidor, y además rompía la validación del segmento.
- **Alternativa en producción:** sesión en una cookie `httpOnly`, que permitiría verificarla en el servidor (proxy) y prerenderizar.

## D-14 · Eliminar: GET del PDF y DELETE (T-07)
- **Contexto:** el PDF pide `GET /products/:id/delete` "usado desde un enlace de la tabla". Un GET que borra puede dispararse por el prefetch de los enlaces de Next.js, por crawlers o desde el historial.
- **Decisión:** la API expone `GET /products/:id/delete` (contrato del PDF, token en `Authorization: Bearer` porque es un GET, D-09) y `DELETE /products/:id` (token en el body, como el resto de escrituras). Ambas exigen rol admin y responden 204. El Front elimina con un botón y un diálogo de confirmación que llama a `DELETE`; nunca usa un `<Link>`.
- **HU:** HU-02.

## D-15 · Auditoría enviada por el Front, validada por la API (T-09)
- **Contexto:** HU-02 CA-7 pide que el formulario envíe `dateAdded`, `addedBy`, `updatedDate` y `modifiedBy` tal como el usuario los ve. Sin control, la auditoría se puede falsear.
- **Decisión:** el formulario muestra los 4 campos (solo lectura) precargados y los envía. La API los exige con formato ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ssZ`) y además valida:
  - Al crear: `addedBy` y `modifiedBy` deben ser el usuario del token.
  - Al editar: `modifiedBy` debe ser el usuario del token; `dateAdded` y `addedBy` no pueden cambiar respecto a lo guardado.
  - `updatedDate` no puede ser anterior a `dateAdded`.
  - Si algo falla → 400 indicando el campo.
- **Alternativa en producción:** la API calcula la auditoría (usuario del token y hora del servidor) y el Front solo la muestra.

## D-16 · UpcCode duplicado → 409 Conflict (T-10)
- **Decisión:** el Front descarga el listado completo y avisa antes de enviar (CA-5). La garantía real es la restricción `UNIQUE` de la BD: un UPC repetido, incluso por una condición de carrera entre dos admins, responde **409** con `fields.upcCode`.

## D-17 · PUT y PATCH
- **Decisión:** `PUT /products/:id` reemplaza el producto completo (mismos campos obligatorios que al crear). `PATCH /products/:id` actualiza solo los campos enviados, pero siempre exige `updatedDate` y `modifiedBy`. El Front usa PUT. El `id` debe ser un entero positivo (400 si no lo es).

## D-18 · Listado completo sin paginación (T-12)
- **Decisión:** `GET /products` devuelve todos los productos (CA-1), ordenados por id, con un solo query (`include` de subcategoría y categoría, sin N+1). El Front filtra en el cliente por descripción o UPC. Con 114 filas no hace falta paginar.

## D-19 · Permisos en la UI como complemento de la API (HU-04)
- **Decisión:** la autorización real la hace el `RolesGuard` de la API (403). La UI usa un componente `<Can role="admin">` que oculta crear, editar y eliminar al manager. Si el manager escribe a mano `/products/new` o `/products/:id/edit`, la pantalla muestra que su rol no lo permite y no renderiza el formulario. El rol se lee del token solo para la UI; manipularlo en `localStorage` no da permisos, porque la API vuelve a validar la firma.

## D-20 · Compose propio de la solución con la API como perfil opcional (HU-E2)
- **Contexto:** HU-E2 pide usar `/health` como healthcheck en docker-compose. El README entregado permite copiar y extender el compose, y acordamos no modificar los archivos de la raíz.
- **Decisión:** `catalogo-upc/docker-compose.yml` incluye el de la raíz (`include: ../docker-compose.yml`) y agrega el servicio `api`. Ese servicio se construye con `apps/api/Dockerfile`, espera a que la BD esté healthy, aplica las migraciones al arrancar y declara un healthcheck contra `GET /health`. Va en el perfil `api`: `npm run db:up` sigue levantando solo la BD, y `npm run stack:up` levanta la API en Docker.
- **Imagen:** multi-stage sobre `node:22-alpine`. La imagen final conserva el CLI de Prisma para correr `migrate deploy` al arrancar; en producción las migraciones irían en un job aparte.

## D-21 · /health público y sin X-Jwt-Secret
- **Decisión:** `GET /health` no exige token ni `X-Jwt-Secret` (lo consulta Docker, que no tiene credenciales). Responde **200** si la API y la BD están arriba y **503** si la BD no responde (`SELECT 1` con un límite de 2 s). Así el healthcheck falla cuando la API no puede atender peticiones de verdad. No expone datos sensibles: solo estados, latencia, uptime y versión.

## D-22 · Paginación en el Front y tabla de datos (mejora posterior a las HU)
- **Contexto:** con 114 productos el listado era largo de recorrer. El PDF pide que `GET /products` liste todos los productos (HU-02 CA-1) y que el Front revise el UPC contra el listado completo (CA-5).
- **Decisión:** la API no cambia y sigue devolviendo todo. La tabla pagina, ordena y filtra en el navegador con TanStack Table (patrón data-table de shadcn):
  - 10, 20 o 50 filas por página, con primera, anterior, siguiente y última.
  - Texto "Mostrando 1–10 de 114".
  - Columnas ordenables.
  - Búsqueda por descripción o UPC y filtro por categoría, aplicados sobre todo el catálogo.
  - Al cambiar el filtro se vuelve a la página 1.
- **Versión:** `@tanstack/react-table` **8.21.3**, no la v9 (agosto de 2026, API nueva). Es el mismo criterio que con Prisma (D-05).
- **Alternativa en producción:** paginación en la API (`?page&pageSize`) cuando el catálogo crezca.

## D-23 · Reporte de la carga inicial (MEJ-02)
- **Contexto:** la carga guarda las 120 filas del CSV en `product_import_rows` con su estado y motivos (D-01), pero solo se veían en la respuesta de `POST /load` o en la BD.
- **Decisión:**
  - `GET /load/report` (token requerido; admin y manager, porque es solo lectura) devuelve el resumen y las filas ordenadas por línea: línea, Id de origen, estado, motivos, texto original y el producto vinculado si lo hay.
  - El Front lo muestra en `/load-report`, con tarjetas de resumen, un filtro por estado y la tabla paginada de MEJ-01. Se llega desde el encabezado ("Carga inicial").
- **Sin cambios de esquema:** se lee el staging que ya existe.
