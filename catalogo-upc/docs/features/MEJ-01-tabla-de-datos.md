# MEJ-01 · Tabla de datos con paginación

**Origen:** pedido del usuario después de completar las HU ("para mejorar la visualización agreguemos paginación y que los datos se vean en una tabla").
**Estado:** verificada (2026-11-27)

## Objetivo
Convertir el listado de productos en una tabla de datos: paginada, ordenable y filtrable, sin cambiar el contrato de la API del PDF (D-22).

## Criterios
| # | Criterio | Prueba(s) | Archivo | Estado |
|---|---|---|---|---|
| M-1 | Muestra 10 filas por página por defecto e indica "Mostrando X–Y de N" | unit + e2e | `apps/web/src/features/products/components/products-table.test.tsx`, `e2e/tests/mej-01-data-table.spec.ts` | ✅ |
| M-2 | Navega con primera / anterior / siguiente / última; los botones se deshabilitan en los extremos | unit + e2e | ídem | ✅ |
| M-3 | Permite elegir 10, 20 o 50 filas por página | unit | ídem | ✅ |
| M-4 | Las columnas se ordenan al hacer clic (ascendente/descendente, con `aria-sort`) | unit + e2e | ídem | ✅ |
| M-5 | La búsqueda (descripción o UPC) y el filtro por categoría actúan sobre todo el catálogo y vuelven a la página 1 | unit + e2e | ídem | ✅ |
| M-6 | HU-02 CA-1 se sigue cumpliendo: el total de la tabla es igual a los productos que devuelve la API y todos son alcanzables paginando | e2e (adaptado) | `e2e/tests/hu-02-products.spec.ts`, `hu-04-manager.spec.ts` | ✅ |

## Impacto en pruebas existentes
- Las E2E que contaban filas (HU-02 CA-1, HU-04 CA-1) pasan a comparar el total ("de N") con la respuesta de la API.
- Las que buscaban una fila recién creada filtran primero: un producto nuevo queda en la última página.

## Plan de tareas
1. [x] Dependencia + pruebas unitarias de la tabla (rojo) — `test(web): especificar la tabla de datos paginada`
2. [x] Tabla con TanStack Table + paginación reutilizable — `feat(web): tabla de productos paginada, ordenable y con filtro por categoría`
3. [x] Adaptar E2E existentes + E2E de la mejora — `test(e2e): ...`
4. [x] Verificación y documentación — `docs: ...`

## Evidencia de verificación
2026-11-27, con los comandos encadenados con `&&`.

```
$ npm run lint && npm run typecheck          → OK (0 avisos)
$ npm run test:jest                          → API 130 · Web 51 (7 nuevas de la tabla) · Integración 62
$ npx playwright test --repeat-each=3 -c e2e → 95 passed
  ✓ M-1 y M-2: pagina de 10 en 10 y navega hasta la última página
  ✓ M-4: ordena por UpcCode de mayor a menor
  ✓ M-5: el filtro por categoría y la búsqueda actúan sobre todo el catálogo
  ✓ HU-02 CA-1 (adaptada): el total de la tabla es igual al de la API y se llega a la última página
$ next build                                 → 7 rutas
```

Antes de adaptar las E2E se corrieron las existentes: fallaron exactamente las 4 que anticipaba la spec (HU-02 CA-1, las dos de CA-7 y HU-04 CA-1), todas porque las filas buscadas quedaban en otra página.

## Uso de IA
- Prompt recibido: "para mejorar la visualización agreguemos paginación y que los datos se vean en una tabla".
- Herramienta: Claude Code (Opus 5.5) con `goes-feature`, `shadcn` (patrón data-table), `vercel-composition-patterns`, `playwright-best-practices`, `playwright-cli` y superpowers (TDD, verificación).
- Decisiones confirmadas por el usuario antes de escribir código: paginar en el Front, sin tocar el contrato de la API del PDF, y una tabla de datos completa con orden y filtro por categoría.
- **Aceptado:**
  - TanStack Table con estado controlado.
  - Paginación y encabezado ordenable genéricos en `components/data-table/`, reutilizables en otras tablas.
  - `aria-sort` y nombres accesibles en todos los controles.
- **Modificado:**
  - Se fijó `@tanstack/react-table` 8.21.3 en lugar de la v9 (API nueva de agosto de 2026), con el mismo criterio que Prisma.
  - `autoResetPageIndex: false` y reinicio manual al filtrar: con el reinicio automático, eliminar un producto devolvía a la página 1.
  - Si se elimina el último producto de la última página, la tabla retrocede a la página anterior.
- **Avisos de lint resueltos:**
  - ESLint revisaba `coverage/`; se excluyó.
  - `useReactTable` es incompatible con React Compiler (limitación conocida de la v8); el proyecto no lo usa y quedó anotado en el código.
