# HU-E1 · Pruebas automatizadas

**Prioridad:** Extra · **Orden sugerido:** 1.º
**Estado:** spec

## Historia
**Como** dueño del producto, **quiero** pruebas unitarias de las reglas de negocio de productos y de la autenticación, **para** reducir errores en cambios futuros.

## Matriz de trazabilidad
| CA | Criterio (PDF) | Prueba(s) | Archivo | Estado |
|---|---|---|---|---|
| CA-1 | Pruebas con Jest ejecutables con un comando documentado | `npm run test:jest` (unitarias de API y web + integración de la API) y `npm run test:cov` (cobertura) | `catalogo-upc/package.json`, README | ⬜ |
| CA-2a | Cubren campos obligatorios | unit DTO (nuevo, sin BD) · unit formulario web · integración 400 con `fields` | `apps/api/src/products/dto/create-product.dto.spec.ts`, `apps/web/.../product-form.test.tsx`, `apps/api/test/products.e2e-spec.ts` | ⬜ |
| CA-2b | Cubren UPC único | unit servicio (409, carrera, edición) · unit web (revisión del listado) · integración 409 | `apps/api/src/products/products.service.spec.ts`, `apps/web/src/features/products/upc-availability.test.ts`, `products.e2e-spec.ts` | ⬜ |
| CA-2c | Cubren login | unit AuthService (token HS256 con el rol; usuario inexistente; contraseña incorrecta; token falsificado o `alg: none`) · unit guards · unit web (LoginForm, http-client) · integración `/auth/login` | `apps/api/src/auth/**/*.spec.ts`, `apps/web/src/features/auth/**`, `apps/api/test/auth.e2e-spec.ts` | ⬜ |
| CA-2d | Cubren permisos por rol | unit RolesGuard · unit `<Can>` · integración 403 sobre endpoints reales y "nada cambia" | `roles.guard.spec.ts`, `can.test.tsx`, `apps/api/test/manager.e2e-spec.ts` | ⬜ |

## Validación por mutación
Para cada área se introduce un error a propósito en el código, se comprueba que las pruebas fallan y se restaura con `git checkout`:

| Área | Mutación |
|---|---|
| Obligatorios | quitar `@IsNotEmpty` de `categoryCode` en el DTO |
| UPC único | quitar la verificación previa del servicio; después, también la conversión del error de UNIQUE a 409 |
| Login | aceptar cualquier contraseña |
| Roles | `RolesGuard` siempre deja pasar |

## Plan de tareas
1. [ ] Unit del DTO de producto (campos obligatorios sin BD) — `test(products): validar campos obligatorios del DTO sin base de datos`
2. [ ] Comandos `test:jest` y `test:cov` — `build: agregar comandos test:jest y test:cov`
3. [ ] Mutaciones por área y cobertura — evidencia
4. [ ] README y evidencia — `docs(hu-e1): ...`

## Evidencia de verificación
_(pendiente)_

## Uso de IA
- Prompt recibido: `/goes-feature HU-E1`.
- Aceptado / modificado / descartado: _(al cierre)_
