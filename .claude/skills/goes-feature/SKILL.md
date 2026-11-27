---
name: goes-feature
description: Usar cuando se recibe una historia de usuario (HU-01..HU-04, HU-E1..HU-E3 o una HU nueva en formato Como/Quiero/Para con criterios Dado/Cuando/Entonces) del proyecto Catálogo de Productos UPC y hay que materializarla end-to-end en NestJS + Prisma + PostgreSQL + Next.js + shadcn/ui con pruebas unitarias, de integración y E2E con Playwright. También cuando se pide "implementar la HU", "materializar la historia", "goes-feature HU-02" o continuar una HU a medio hacer.
---

# goes-feature — de historia de usuario a feature e2e verificada

## Principio

Cada criterio de aceptación (CA) de la HU se convierte en **al menos una prueba que falla primero** y en código que la hace pasar, en backend y frontend, y la HU solo se da por terminada cuando la matriz CA → prueba está en verde con evidencia de ejecución. El PDF (`PruebaTecnica_Productos_UPC.pdf`) es la fuente de verdad; cuando un requisito choca con buenas prácticas se cumple el requisito y la decisión queda registrada, nunca se "arregla" ni se ignora en silencio.

## Ubicación

- **Raíz del repo:** solo el material entregado (`PruebaTecnica_Productos_UPC.pdf`, `data/`, `docker-compose.yml`, `README.md` original con la sección "Solución", `.env.example`/`.env` de PostgreSQL) y `.claude/`. Esos archivos no se modifican; la excepción es la sección "Solución" del README raíz.
- **`catalogo-upc/`:** toda la solución (monorepo npm). **Todas las rutas de esta skill son relativas a `catalogo-upc/`** y los comandos `npm` se ejecutan desde ahí.
- El docker-compose se usa con `docker compose -f ../docker-compose.yml ...`.

## Contexto obligatorio

Antes de la Fase 1 leer:
- `docs/analisis-prueba.md` — análisis del PDF: entregables, reglas, CA por HU, pesos de evaluación, ambigüedades.
- `references/project-context.md` — stack, estructura del monorepo, puertos, contrato de API y auth.
- `references/spec-traps.md` — conflictos conocidos del enunciado y del CSV, con la decisión por defecto.

## Fases (crear un todo por fase)

### Fase 0 — Estado
1. Identificar la HU: si el usuario da solo el id, extraer su texto del PDF (`Read` con `pages`).
2. Revisar si existe `docs/features/<HU>.md`: si existe, retomar desde la primera fase incompleta.
3. Confirmar que existen las piezas previas (repo git, `apps/api`, `apps/web`, `e2e/`). Si falta el andamiaje y la HU lo necesita, ejecutar primero el **Bootstrap** de `references/project-context.md`.

### Fase 1 — Materializar la HU (spec)
Crear `docs/features/<HU>.md` a partir de `templates/feature-spec.md`. Contiene, en este orden:
1. Historia (Como/Quiero/Para), prioridad y valor de negocio, copiados del PDF.
2. **Matriz de trazabilidad**: una fila por CA con columnas `CA | Capa (api/web/db) | Prueba(s) | Archivo de prueba | Estado`.
3. Definition of Done y notas técnicas del PDF como checklist.
4. Trampas aplicables (ids de `spec-traps.md`) y la decisión tomada para cada una.
5. Plan de tareas: pasos de 2–10 min ordenados backend → frontend → e2e, cada uno con su commit convencional previsto.

Si una trampa aplicable no tiene decisión registrada en `docs/decisions.md`, preguntar al usuario con `AskUserQuestion` (opción por defecto marcada como Recommended) **antes** de escribir código y registrar la respuesta. Para planes grandes se puede usar `superpowers:writing-plans`.

### Fase 2 — Base de datos (si la HU toca el modelo)
Cargar `supabase-postgres-best-practices` y `prisma-orm-setup` / `prisma-client-api` / `prisma-cli`. Cambios de esquema solo por migración Prisma (`prisma migrate dev --name <slug>`), nunca `db push`. Índices y constraints (unique, FK, check) en la BD, no solo en código.

### Fase 3 — Backend (NestJS) con TDD
Cargar `nestjs-best-practices`, `javascript-typescript-jest` y seguir `superpowers:test-driven-development`.
- Por cada CA de capa api: escribir la prueba (unit del service o e2e de Nest con `supertest`), ejecutarla y **verla fallar**, implementar lo mínimo, verla pasar.
- Estructura por módulo de dominio: `module / controller / service / dto / repository(Prisma)`. Controllers delgados; reglas de negocio en services; validación con `class-validator` + `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`).
- Errores HTTP mediante un `ExceptionFilter` global con el formato definido en `project-context.md`.
- Commit por cada ciclo verde.

### Fase 4 — Frontend (Next.js + shadcn/ui)
Cargar `nextjs-app-router-patterns`, `shadcn`, `vercel-react-best-practices`, `vercel-composition-patterns` y `frontend-design`. Seguir `references/frontend-standards.md`. Componentes de shadcn se agregan con el CLI (`npx shadcn@latest add <comp>`), nunca copiados a mano.

### Fase 5 — E2E con Playwright
Cargar `playwright-best-practices`; usar `playwright-cli` para explorar la UI en vivo y obtener locators. Seguir `references/testing-strategy.md`. Cada CA visible para el usuario tiene un `test()` cuyo título empieza con el id: `test('HU-02 CA-4: no guarda sin upcCode', ...)`.

### Fase 6 — Verificación (gate)
Seguir `superpowers:verification-before-completion`. Ejecutar y pegar la salida resumida en `docs/features/<HU>.md`:
```bash
npm run db:up && docker compose -f ../docker-compose.yml ps   # db healthy
npm run lint && npm run typecheck                    # raíz (workspaces)
npm run test -w apps/api && npm run test:e2e -w apps/api
npm run test -w apps/web
npx playwright test                                  # desde e2e/
```
Actualizar la columna Estado de la matriz. Si algo falla: `superpowers:systematic-debugging`, no parches a ciegas.

### Fase 7 — Cierre
1. README de `catalogo-upc/` (y si cambia el arranque, la sección "Solución" del README raíz): comandos nuevos, variables de entorno, sección **Supuestos y decisiones** sincronizada con `docs/decisions.md`.
2. Uso de IA: el proyecto **no usa carpeta `ia/`**. El registro vive en `.claude/` (skills) y en `docs/features/<HU>.md`: añadir ahí una sección "Uso de IA" con el prompt recibido y qué se aceptó, modificó o descartó de lo generado y por qué.
3. Commits incrementales con Conventional Commits en español, un cambio lógico por commit (`feat(products): ...`, `test(e2e): ...`, `docs(ia): ...`). Nunca un único commit con toda la HU.
4. Reportar al usuario: matriz CA → prueba con estado, decisiones tomadas y lo pendiente.

## Referencia rápida de skills por capa

| Capa | Skills |
|---|---|
| Proceso | superpowers:writing-plans, superpowers:test-driven-development, superpowers:verification-before-completion, superpowers:systematic-debugging |
| BD | supabase-postgres-best-practices, prisma-orm-setup, prisma-client-api, prisma-cli |
| API | nestjs-best-practices, javascript-typescript-jest |
| Web | nextjs-app-router-patterns, shadcn, vercel-react-best-practices, vercel-composition-patterns, frontend-design |
| E2E | playwright-best-practices, playwright-cli |

## Errores comunes

| Error | Corrección |
|---|---|
| Escribir código antes de la matriz CA → prueba | La Fase 1 es la entrada de todo lo demás |
| Validar solo en el front | Toda regla se aplica en la API; el front la duplica solo por UX |
| Permisos por rol ocultando botones | El 403 lo da un `RolesGuard` en la API; ocultar en UI es adicional (HU-04 CA-3 y CA-4) |
| Guardar UpcCode como texto o perder ceros a la izquierda | `BigInt` en BD, serializar con `padStart(12, '0')` (ver trampa T-01) |
| Dar la HU por hecha con pruebas sin ejecutar | Gate de la Fase 6 con salida real |
| Implementar una trampa del enunciado sin dejar constancia | Registrar en `docs/decisions.md` y README |
| Selectores CSS frágiles en Playwright | `getByRole` / `getByLabel`; `data-testid` solo como último recurso |
