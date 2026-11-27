# HU-E1 · Pruebas automatizadas

**Prioridad:** Extra · **Orden sugerido:** 1.º
**Estado:** verificada (2026-11-27)

## Historia
**Como** dueño del producto, **quiero** pruebas unitarias de las reglas de negocio de productos y de la autenticación, **para** reducir errores en cambios futuros.

## Matriz de trazabilidad
| CA | Criterio (PDF) | Prueba(s) | Archivo | Estado |
|---|---|---|---|---|
| CA-1 | Pruebas con Jest ejecutables con un comando documentado | `npm run test:jest` (unitarias de API y web + integración de la API) y `npm run test:cov` (cobertura) | `catalogo-upc/package.json`, README | ✅ |
| CA-2a | Cubren campos obligatorios | unit DTO (nuevo, sin BD) · unit formulario web · integración 400 con `fields` | `apps/api/src/products/dto/create-product.dto.spec.ts`, `apps/web/.../product-form.test.tsx`, `apps/api/test/products.e2e-spec.ts` | ✅ |
| CA-2b | Cubren UPC único | unit servicio (409, carrera, edición) · unit web (revisión del listado) · integración 409 | `apps/api/src/products/products.service.spec.ts`, `apps/web/src/features/products/upc-availability.test.ts`, `products.e2e-spec.ts` | ✅ |
| CA-2c | Cubren login | unit AuthService (token HS256 con el rol; usuario inexistente; contraseña incorrecta; token falsificado o `alg: none`) · unit guards · unit web (LoginForm, http-client) · integración `/auth/login` | `apps/api/src/auth/**/*.spec.ts`, `apps/web/src/features/auth/**`, `apps/api/test/auth.e2e-spec.ts` | ✅ |
| CA-2d | Cubren permisos por rol | unit RolesGuard · unit `<Can>` · integración 403 sobre endpoints reales y "nada cambia" | `roles.guard.spec.ts`, `can.test.tsx`, `apps/api/test/manager.e2e-spec.ts` | ✅ |

## Validación por mutación
Para cada área se introduce un error a propósito en el código, se comprueba que las pruebas fallan y se restaura con `git checkout`:

| Área | Mutación |
|---|---|
| Obligatorios | quitar `@IsNotEmpty` de `categoryCode` en el DTO |
| UPC único | quitar la verificación previa del servicio; después, también la conversión del error de UNIQUE a 409 |
| Login | aceptar cualquier contraseña |
| Roles | `RolesGuard` siempre deja pasar |

## Plan de tareas
1. [x] Unit del DTO de producto (campos obligatorios sin BD) — `test(products): validar campos obligatorios del DTO sin base de datos`
2. [x] Comandos `test:jest` y `test:cov` — `build: agregar comandos test:jest y test:cov`
3. [x] Mutaciones por área y cobertura — evidencia
4. [x] README y evidencia — `docs(hu-e1): ...`

## Evidencia de verificación
2026-11-27, con los comandos encadenados con `&&`.

```
$ npm run lint && npm run typecheck   → OK
$ npm run test:jest
  API unitarias        Test Suites: 14 passed · Tests: 130 passed
  Web unitarias        Test Suites:  8 passed · Tests:  44 passed
  API integración      Test Suites:  5 passed · Tests:  62 passed
$ npx playwright test -c e2e          → 30 passed (sin regresiones)
```

### Cobertura (`npm run test:cov`)
| Archivo (reglas de negocio) | Líneas |
|---|---|
| `products.service.ts` | 97% |
| `auth.service.ts`, `jwt-auth.guard.ts`, `jwt-secret.guard.ts`, `roles.guard.ts` | 100% |
| `create-product.dto.ts`, `upc.ts`, `import-plan.ts` | 100% |
| `row-normalizer.ts` | 95% |
| Web (todas las unitarias) | 93% |

El total de la API en unitarias es 57% porque los controllers, módulos y repositorios se prueban en integración (contra PostgreSQL), y esa ejecución no suma a esta cobertura.

### Validación por mutación
Se introduce un error a propósito, se corren las pruebas del área y se restaura con `git checkout` (el script verifica que el archivo quede limpio):

| Área | Mutación | Unitarias | Integración |
|---|---|---|---|
| Obligatorios | sin `@IsNotEmpty` en `categoryCode` | 3 fallan | 1 falla |
| Login | acepta cualquier contraseña | 1 falla | 2 fallan |
| Roles | `RolesGuard` siempre deja pasar | 1 falla | 7 fallan |
| UPC único (a) | sin la verificación previa del servicio | 1 falla (edición) | 0: la restricción UNIQUE de la BD sigue respondiendo 409 |
| UPC único (b) | sin verificación previa ni conversión del error de UNIQUE | 3 fallan | 2 fallan |

La fila (a) muestra la defensa en profundidad: quitar una capa no rompe el comportamiento visible, pero la prueba unitaria la detecta igual.

## Uso de IA
- Prompt recibido: `/goes-feature HU-E1`.
- Herramienta: Claude Code (Opus 5.5) con `goes-feature`, `javascript-typescript-jest` y superpowers (TDD, verificación).
- **Punto de partida:** las pruebas de las cuatro áreas ya existían, repartidas en HU-01 a HU-04. Esta HU las mapeó con el reporte JSON de Jest y cubrió dos huecos:
  - Campos obligatorios en la API sin BD (prueba unitaria del DTO con el mismo `ValidationPipe` y la misma fábrica de errores).
  - Un único comando para todo Jest (`test:jest`) y otro para la cobertura (`test:cov`).
- **Modificado:**
  - Se configuró `@typescript-eslint/no-unused-vars` con `ignoreRestSiblings` y el prefijo `_`, después de esquivar la regla tres veces al omitir propiedades con rest.
  - La clasificación automática por palabras clave mezclaba áreas; la matriz final se armó revisando cada archivo.
- **Validación:** en lugar de asumir que las pruebas cubren las áreas, se hizo una mutación por área. Todas fueron detectadas, y la de UPC único mostró que cada capa (servicio y BD) tiene su propia prueba.
