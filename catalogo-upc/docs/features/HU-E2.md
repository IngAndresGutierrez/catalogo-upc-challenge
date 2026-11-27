# HU-E2 · Monitoreo de salud

**Prioridad:** Extra · **Orden sugerido:** 2.º
**Estado:** spec

## Historia
**Como** operador del sistema, **quiero** un endpoint que indique el estado de la API y de la base de datos, **para** detectar fallas rápidamente.

## Matriz de trazabilidad
| CA | Criterio (PDF) | Capa | Prueba(s) | Archivo | Estado |
|---|---|---|---|---|---|
| CA-1 | Endpoint `/health` que reporta el estado de la API y de la conexión a la BD | api | unit (HealthService: BD arriba, caída y lenta) + integración (200 sin credenciales; 503 si la BD falla) + e2e API | `apps/api/src/health/health.service.spec.ts`, `apps/api/test/health.e2e-spec.ts`, `e2e/tests/hu-e2-health.spec.ts` | ⬜ |
| CA-2 | Usado como healthcheck en docker-compose | infra | verificación de Docker: el contenedor `api` llega a `healthy`; con la BD detenida pasa a `unhealthy` y `/health` responde 503 | evidencia en este documento (`docker inspect`) | ⬜ |

## Contrato
```json
GET /health → 200
{ "status": "ok", "timestamp": "2026-11-27T10:00:00Z",
  "api": { "status": "up", "uptimeSeconds": 42, "version": "0.0.1" },
  "database": { "status": "up", "latencyMs": 3 } }

GET /health → 503 (BD caída)
{ "status": "error", ..., "database": { "status": "down", "error": "Can't reach database server" } }
```

## Trampas aplicables
| Trampa | Decisión | Registro |
|---|---|---|
| — | Compose propio que incluye el de la raíz; API en el perfil opcional `api` | [D-20](../decisions.md) |
| — | `/health` público, sin X-Jwt-Secret; 503 si la BD no responde | [D-21](../decisions.md) |

## Plan de tareas
1. [ ] HealthService (TDD unit) — `feat(health): reportar el estado de la API y de la base de datos`
2. [ ] Controller público + integración — `feat(health): exponer GET /health sin credenciales`
3. [ ] Dockerfile de la API — `build(api): agregar Dockerfile multi-stage`
4. [ ] Compose de la solución con healthcheck — `build: agregar compose con la API y healthcheck contra /health`
5. [ ] E2E + verificación con Docker — `test(e2e): cubrir /health HU-E2`
6. [ ] README y evidencia — `docs(hu-e2): ...`

## Evidencia de verificación
_(pendiente)_

## Uso de IA
- Prompt recibido: `/goes-feature HU-E2`.
- Aceptado / modificado / descartado: _(al cierre)_
