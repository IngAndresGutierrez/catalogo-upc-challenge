# HU-E3 · Selección dependiente Categoría → SubCategoría

**Prioridad:** Extra · **Orden sugerido:** 3.º
**Estado:** spec

## Historia
**Como** administrador del catálogo, **quiero** que al elegir una Categoría solo se muestren sus SubCategorías, **para** evitar errores de clasificación.

## Matriz de trazabilidad
| CA | Criterio (PDF) | Capa | Prueba(s) | Archivo | Estado |
|---|---|---|---|---|---|
| CA-1 | Al cambiar la Categoría se recargan las SubCategorías | web | unit (las opciones cambian con la categoría) + e2e (se pide `GET /categories/:code/subcategories` de la nueva categoría y las opciones cambian) | `apps/web/src/features/products/components/product-form.test.tsx`, `e2e/tests/hu-e3-dependent-select.spec.ts` | ⬜ |
| CA-2 | Al cambiar la Categoría se limpia la selección anterior | web | unit (alta y edición) + e2e (el combo vuelve al placeholder y guardar sin elegir pide la subcategoría) | ídem | ⬜ |

**Estado de partida:** la funcionalidad existe desde HU-02 (CA-6). Esta HU agrega las pruebas específicas y comprueba con una mutación que fallan si se quita la limpieza.

## Trampas aplicables
Ninguna.

## Plan de tareas
1. [ ] Pruebas unitarias del formulario (alta y edición) — `test(web): cubrir la selección dependiente Categoría → SubCategoría`
2. [ ] Prueba de mutación (quitar la limpieza → las pruebas fallan → restaurar)
3. [ ] E2E HU-E3 — `test(e2e): cubrir recarga y limpieza de subcategorías HU-E3`
4. [ ] Evidencia — `docs(hu-e3): ...`

## Evidencia de verificación
_(pendiente)_

## Uso de IA
- Prompt recibido: `/goes-feature HU-E3`.
- Aceptado / modificado / descartado: _(al cierre)_
