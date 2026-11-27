# HU-E3 · Selección dependiente Categoría → SubCategoría

**Prioridad:** Extra · **Orden sugerido:** 3.º
**Estado:** verificada (2026-11-27)

## Historia
**Como** administrador del catálogo, **quiero** que al elegir una Categoría solo se muestren sus SubCategorías, **para** evitar errores de clasificación.

## Matriz de trazabilidad
| CA | Criterio (PDF) | Capa | Prueba(s) | Archivo | Estado |
|---|---|---|---|---|---|
| CA-1 | Al cambiar la Categoría se recargan las SubCategorías | web | unit (las opciones cambian con la categoría) + e2e (se pide `GET /categories/:code/subcategories` de la nueva categoría y las opciones cambian) | `apps/web/src/features/products/components/product-form.test.tsx`, `e2e/tests/hu-e3-dependent-select.spec.ts` | ✅ |
| CA-2 | Al cambiar la Categoría se limpia la selección anterior | web | unit (alta y edición) + e2e (el combo vuelve al placeholder y guardar sin elegir pide la subcategoría) | ídem | ✅ |

**Estado de partida:** la funcionalidad existe desde HU-02 (CA-6). Esta HU agrega las pruebas específicas y comprueba con una mutación que fallan si se quita la limpieza.

## Trampas aplicables
Ninguna.

## Plan de tareas
1. [x] Pruebas unitarias del formulario (alta y edición) — `test(web): cubrir la selección dependiente Categoría → SubCategoría`
2. [x] Prueba de mutación (quitar la limpieza → las pruebas fallan → restaurar)
3. [x] E2E HU-E3 — `test(e2e): cubrir recarga y limpieza de subcategorías HU-E3`
4. [x] Evidencia — `docs(hu-e3): ...`

## Evidencia de verificación
2026-11-27, desde cero y con los comandos encadenados con `&&`.

```
$ npm run lint && npm run typecheck          → OK
$ npm run test                               → API: 116 passed · Web: 44 passed (3 de HU-E3)
$ npm run test:e2e -w apps/api               → 62 passed
$ npx playwright test --repeat-each=3 -c e2e → 86 passed
  ✓ HU-E3 CA-1 y CA-2: al cambiar la categoría se recargan las subcategorías y se limpia la elegida
  ✓ HU-E3 CA-2: al editar, cambiar la categoría limpia la subcategoría guardada
```

### Prueba de mutación
Se eliminó temporalmente `form.setValue("subcategoryCode", "")` en `product-form.tsx`:

```
--- mutación aplicada (sin limpieza):
  ● HU-E3 … CA-2: al cambiar la categoría se limpia la subcategoría elegida (alta)
  ● HU-E3 … CA-2: también se limpia al editar un producto ya clasificado
Tests: 2 failed, 8 passed, 10 total
--- restaurado (git checkout):
Tests: 10 passed, 10 total
```

Esto confirma que las pruebas protegen el comportamiento. También muestra que reiniciar el `Select` (con `key`) no alcanza: sin la limpieza, el formulario conservaría la subcategoría anterior y la enviaría.

## Uso de IA
- Prompt recibido: `/goes-feature HU-E3`.
- Herramienta: Claude Code (Opus 5.5) con `goes-feature`, `playwright-best-practices` y superpowers (TDD, verificación).
- **Nota de proceso:** la funcionalidad se construyó en HU-02 porque CA-6 la necesitaba, así que estas pruebas no podían fallar primero. En lugar de una fase en rojo artificial, se hizo una prueba de mutación (quitar la limpieza → fallan 2 pruebas → restaurar) para comprobar que detectan el error.
- **Aceptado:** pruebas de alta y de edición (un producto ya clasificado es el caso con más riesgo de enviar una subcategoría ajena), y en E2E se verifica que se pide `GET /categories/:code/subcategories` de la nueva categoría.
