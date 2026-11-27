# MEJ-02 · Reporte de la carga inicial

**Origen:** mejora propuesta tras completar las HU ("Reporte de la carga inicial: pantalla con las 120 filas del CSV, motivo, línea original y filtro por estado").
**Estado:** spec

## Historia
**Como** dueño del catálogo, **quiero** ver qué pasó con cada fila del CSV en la carga inicial, **para** saber qué se cargó tal cual, qué se corrigió y qué se rechazó, y por qué.

## Matriz de trazabilidad
| # | Criterio | Capa | Prueba(s) | Archivo | Estado |
|---|---|---|---|---|---|
| R-1 | `GET /load/report` devuelve el resumen (total, cargadas, normalizadas, rechazadas, fecha) y las 120 filas ordenadas por línea | api | unit (servicio) + integración | `apps/api/src/load/report/import-report.service.spec.ts`, `apps/api/test/load-report.e2e-spec.ts` | ⬜ |
| R-2 | Cada fila trae Id de origen, estado, motivos, texto original y el producto vinculado (si no fue rechazada) | api | integración (línea 39 rechazada por notación científica, sin producto; línea 45 normalizada, con producto) | ídem | ⬜ |
| R-3 | Requiere token; admin y manager pueden consultarlo | api | integración (401 sin token; 200 con manager) | ídem | ⬜ |
| R-4 | La pantalla muestra el resumen en tarjetas y las filas en la tabla paginada | web | unit + e2e | `apps/web/src/features/load-report/components/*.test.tsx`, `e2e/tests/mej-02-load-report.spec.ts` | ⬜ |
| R-5 | El filtro por estado muestra solo las filas de ese estado | web | unit + e2e (Rechazadas → 6 filas) | ídem | ⬜ |
| R-6 | Desde una fila cargada o normalizada se abre el producto; se llega a la pantalla desde el encabezado | web | e2e | ídem | ⬜ |

## Decisiones
| Tema | Decisión | Registro |
|---|---|---|
| Acceso, ruta y navegación | Admin y manager con token; `GET /load/report` y `/load-report` | [D-23](../decisions.md) |

## Plan de tareas
1. [ ] Servicio y repositorio del reporte (TDD) — `feat(load): construir el reporte de la carga desde el staging`
2. [ ] Endpoint protegido + integración — `feat(load): exponer GET /load/report`
3. [ ] Web: api, tarjetas, filtro y tabla (TDD) — `feat(web): pantalla de reporte de la carga inicial`
4. [ ] Navegación en el encabezado — `feat(web): agregar navegación entre productos y reporte de carga`
5. [ ] E2E — `test(e2e): cubrir el reporte de la carga MEJ-02`
6. [ ] Verificación, README y evidencia — `docs(mej-02): ...`

## Evidencia de verificación
_(pendiente)_

## Uso de IA
- Prompt recibido: `/goes-feature Idea: Reporte de la carga inicial`.
- Aceptado / modificado / descartado: _(al cierre)_
