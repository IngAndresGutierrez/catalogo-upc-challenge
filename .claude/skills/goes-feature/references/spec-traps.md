# Trampas y conflictos del enunciado y del CSV

El enunciado evalúa **criterio** (15% uso de IA con criterio, 10% validaciones y errores) y tiene una defensa técnica en vivo. Varios requisitos chocan con buenas prácticas o con los datos reales. Regla: cumplir lo que el PDF exige de forma explícita, mitigar dentro de lo permitido y registrar cada decisión en `docs/decisions.md` y en la sección "Supuestos y decisiones" del README. Si la decisión por defecto no está confirmada por el usuario, preguntar antes de implementar.

Formato de entrada en `docs/decisions.md`:
```
## D-NN · <título> (trampa T-XX)
- Contexto: qué pide el PDF y por qué es problemático
- Decisión: qué se hizo
- Mitigación / alternativa en producción
- HU afectadas
```

## Datos del CSV (`data/productos.csv`, 120 filas)
Anomalías encontradas al inspeccionarlo:
- UPC duplicados (`778100434956`, `731135748917`); ids de origen duplicados (`2`, `50`).
- UPC inválidos: 11 dígitos (`10433218194`), notación científica (`4.24E+11`), letra O en vez de cero (`32871O122691`), espacios alrededor (` 863794026546 `).
- Una fila con 10 columnas (coma sin comillas en la descripción, Id 118).
- Campos vacíos: descripción (Id 111), CategoryCode (Id 113), SubCategoryCode (Id 114).
- Categoría en minúsculas (`lac`); subcategoría `LAC-LEC` asociada a `BEB` y a `LAC`.
- Fecha no ISO (`15/03/2026 10:00`).
- Un UPC con cero a la izquierda.

### T-00 · "Cargar todas las filas tal como vienen" vs. UPC único y reglas de negocio
Defecto recomendado: carga en dos niveles. (1) Todas las filas crudas se guardan en una tabla de staging `product_import_row` (texto tal cual + número de línea + estado + motivo), así no se pierde ningún registro. (2) Se normalizan (trim, mayúsculas en códigos, fecha alternativa) y se insertan en `products` solo las válidas; las rechazadas quedan en staging con su motivo. El resumen devuelve conteos de categorías, subcategorías, productos cargados, normalizados y rechazados. Idempotente con `upsert` por clave natural (UPC, códigos). Parser CSV real (`csv-parse`), no `split(',')`.
Para duplicados de UPC: gana la fila con `UpdatedDate` más reciente; la otra queda rechazada con motivo.
Para subcategoría en dos categorías: la primera asignación válida gana, conflicto queda reportado.

### T-01 · UpcCode numérico
El PDF pide guardarlo como numérico. Decisión: columna `BIGINT` (12 dígitos caben), API serializa como string de 12 dígitos con `padStart(12, '0')` para no perder ceros a la izquierda; validación `^\d{12}$`.

### T-02 · Contraseñas legibles desde la BD
El PDF pide que soporte pueda leer la contraseña. Es un antipatrón grave (OWASP A02/A07). Opciones: (a) cumplir literal con texto plano y documentar el riesgo; (b) cifrado reversible AES-256-GCM con clave en env (legible por soporte con la clave, no en claro en la BD). Recomendado: (b) y documentar que en producción se usaría hash (argon2/bcrypt) + flujo de reseteo. Preguntar al usuario.

### T-03 · JWT_SECRET enviado por el front (`X-Jwt-Secret`) y token sin expiración
Requisito explícito; se implementa tal cual. El secreto queda expuesto en el bundle (`NEXT_PUBLIC_`). Documentar que en producción el secreto vive solo en el servidor y el token expira con refresh token. Validar que el header exista (401 si falta).

### T-04 · Credenciales en query string (`GET /auth/login?username&password`)
Requisito explícito. Las credenciales quedan en logs y en historial. Mitigar: no loguear la query de esa ruta (excluirla del logger). Documentar alternativa `POST` con body.

### T-05 · Mensaje de login que distingue "usuario no existe" de "contraseña incorrecta"
Requisito explícito (HU-03 CA-2). Habilita enumeración de usuarios. Implementar y documentar; en producción mensaje genérico + rate limiting.

### T-06 · Error 500 con el mensaje técnico completo
Requisito explícito (HU-02 CA-10). Filtrar por entorno: detalle técnico (mensaje + stack + código Prisma) cuando `EXPOSE_ERROR_DETAILS=true` (default en `.env` de la prueba); documentar que en producción se apaga y se usa un `correlationId`. Preguntar al usuario si se prefiere literal sin flag.

### T-07 · Eliminar con `GET /products/:id/delete` y token en el body
Un GET no lleva body y no debería mutar estado (CSRF, prefetch, crawlers). Recomendado: exponer `GET /products/:id/delete` aceptando el token por `Authorization: Bearer` (y opcionalmente por query `token`), y además `DELETE /products/:id` correcto; el front usa la variante que pida el usuario. El front no debe usar `<Link>` para eliminar (Next.js hace prefetch de links): botón + diálogo de confirmación. Preguntar al usuario.

### T-08 · Token en el body para crear/editar/eliminar
Requisito explícito. Implementar un guard que lea `Authorization` en GET y `body.token` en escrituras; el DTO excluye `token` antes de persistir.

### T-09 · El front envía DateAdded/AddedBy/UpdatedDate/ModifiedBy
Requisito explícito (HU-02 CA-7). Riesgo: el cliente puede falsear auditoría. Decisión recomendada: aceptarlos y validarlos (ISO UTC), pero `addedBy`/`modifiedBy` se contrastan con el usuario del token (si difieren, prevalece el token y se documenta). Preguntar.

### T-10 · Detectar UPC duplicado bajando el listado completo en el front
Requisito explícito (HU-02 CA-5). Implementarlo para UX, pero la garantía real es la constraint UNIQUE + 409 en la API (condición de carrera entre dos admins).

### T-11 · CORS para cualquier origen
Requisito explícito. `app.enableCors({ origin: true })`. Documentar que en producción se restringe a dominios conocidos.

### T-12 · "Todos los productos" sin paginación
El PDF pide la tabla con todos los productos. Con 120 filas es aceptable; usar tabla con ordenamiento/filtro en cliente (TanStack Table vía shadcn `data-table`) y documentar que la API soportaría paginación opcional (`?page&pageSize`) sin romper el contrato.
