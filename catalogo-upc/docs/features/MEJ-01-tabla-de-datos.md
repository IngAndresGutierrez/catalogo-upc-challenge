# MEJ-01 · Tabla de datos con paginación

**Origen:** pedido del usuario después de completar las HU ("para mejorar la visualización agreguemos paginación y que los datos se vean en una tabla").
**Estado:** spec

## Objetivo
Convertir el listado de productos en una tabla de datos: paginada, ordenable y filtrable, sin cambiar el contrato de la API del PDF (D-22).

## Criterios
| # | Criterio | Prueba(s) | Archivo | Estado |
|---|---|---|---|---|
| M-1 | Muestra 10 filas por página por defecto e indica "Mostrando X–Y de N" | unit + e2e | `apps/web/src/features/products/components/products-table.test.tsx`, `e2e/tests/mej-01-data-table.spec.ts` | ⬜ |
| M-2 | Navega con primera / anterior / siguiente / última; los botones se deshabilitan en los extremos | unit + e2e | ídem | ⬜ |
| M-3 | Permite elegir 10, 20 o 50 filas por página | unit | ídem | ⬜ |
| M-4 | Las columnas se ordenan al hacer clic (ascendente/descendente, con `aria-sort`) | unit + e2e | ídem | ⬜ |
| M-5 | La búsqueda (descripción o UPC) y el filtro por categoría actúan sobre todo el catálogo y vuelven a la página 1 | unit + e2e | ídem | ⬜ |
| M-6 | HU-02 CA-1 se sigue cumpliendo: el total de la tabla es igual a los productos que devuelve la API y todos son alcanzables paginando | e2e (adaptado) | `e2e/tests/hu-02-products.spec.ts`, `hu-04-manager.spec.ts` | ⬜ |

## Impacto en pruebas existentes
- Las E2E que contaban filas (HU-02 CA-1, HU-04 CA-1) pasan a comparar el total ("de N") con la respuesta de la API.
- Las que buscaban una fila recién creada filtran primero: un producto nuevo queda en la última página.

## Plan de tareas
1. [ ] Dependencia + pruebas unitarias de la tabla (rojo) — `test(web): especificar la tabla de datos paginada`
2. [ ] Tabla con TanStack Table + paginación reutilizable — `feat(web): tabla de productos paginada, ordenable y con filtro por categoría`
3. [ ] Adaptar E2E existentes + E2E de la mejora — `test(e2e): ...`
4. [ ] Verificación y documentación — `docs: ...`

## Evidencia de verificación
_(pendiente)_

## Uso de IA
- Prompt recibido: "para mejorar la visualización agreguemos paginación y que los datos se vean en una tabla".
- Aceptado / modificado / descartado: _(al cierre)_
