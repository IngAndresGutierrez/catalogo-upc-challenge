# HU-E2 · Monitoreo de salud

**Prioridad:** Extra · **Orden sugerido:** 2.º
**Estado:** verificada (2026-11-27)

## Historia
**Como** operador del sistema, **quiero** un endpoint que indique el estado de la API y de la base de datos, **para** detectar fallas rápidamente.

## Matriz de trazabilidad
| CA | Criterio (PDF) | Capa | Prueba(s) | Archivo | Estado |
|---|---|---|---|---|---|
| CA-1 | Endpoint `/health` que reporta el estado de la API y de la conexión a la BD | api | unit (HealthService: BD arriba, caída y lenta) + integración (200 sin credenciales; 503 si la BD falla) + e2e API | `apps/api/src/health/health.service.spec.ts`, `apps/api/test/health.e2e-spec.ts`, `e2e/tests/hu-e2-health.spec.ts` | ✅ |
| CA-2 | Usado como healthcheck en docker-compose | infra | verificación de Docker: el contenedor `api` llega a `healthy`; con la BD detenida pasa a `unhealthy` y `/health` responde 503 | evidencia en este documento (`docker inspect`) | ✅ |

## Contrato
```json
GET /health → 200
{ "status": "ok", "timestamp": "2026-11-27T10:00:00Z",
  "api": { "status": "up", "uptimeSeconds": 42, "version": "0.0.1" },
  "database": { "status": "up", "latencyMs": 3 } }

GET /health → 503 (BD caída)
{ "status": "error", ..., "database": { "status": "down",
  "error": "Raw query failed. Code: `N/A`. Message: `Can't reach database server at db`" } }
```

## Trampas aplicables
| Trampa | Decisión | Registro |
|---|---|---|
| — | Compose propio que incluye el de la raíz; API en el perfil opcional `api` | [D-20](../decisions.md) |
| — | `/health` público, sin X-Jwt-Secret; 503 si la BD no responde | [D-21](../decisions.md) |

## Plan de tareas
1. [x] HealthService (TDD unit) — `feat(health): reportar el estado de la API y de la base de datos`
2. [x] Controller público + integración — `feat(health): exponer GET /health sin credenciales`
3. [x] Dockerfile de la API — `build(api): agregar Dockerfile multi-stage`
4. [x] Compose de la solución con healthcheck — `build: agregar compose con la API y healthcheck contra /health`
5. [x] E2E + verificación con Docker — `test(e2e): cubrir /health HU-E2`
6. [x] README y evidencia — `docs(hu-e2): ...`

## Evidencia de verificación
2026-11-27, desde cero y con los comandos encadenados con `&&`.

```
$ npm run lint && npm run typecheck          → OK
$ npm run test                               → API: 116 passed · Web: 41 passed
$ npm run test:e2e -w apps/api               → 62 passed (2 de /health)
$ npx playwright test --repeat-each=3 -c e2e → 80 passed

$ npm run stack:up                           → Image catalogo-upc-api Built · Container prueba-upc-api Healthy
$ npm run stack:health                       → healthy
$ curl localhost:3000/health                 → HTTP 200 {"status":"ok",...,"database":{"status":"up","latencyMs":2}}
$ curl -X POST localhost:3000/load           → HTTP 200 (la carga funciona dentro de Docker)
$ docker stop prueba-upc-db
$ curl localhost:3000/health                 → HTTP 503 {"status":"error",...,"database":{"status":"down",
                                               "error":"Raw query failed. Code: `N/A`. Message: `Can't reach database server at db`"}}
  docker inspect prueba-upc-api              → unhealthy
$ docker start prueba-upc-db                 → la API vuelve a healthy y /health a HTTP 200
```

## Uso de IA
- Prompt recibido: `/goes-feature HU-E2`.
- Herramienta: Claude Code (Opus 5.5) con `goes-feature`, `nestjs-best-practices` y superpowers (TDD, verificación).
- Decisiones confirmadas por el usuario antes de escribir código: compose propio que incluye el de la raíz (D-20) y la API en un perfil opcional.
- **Aceptado:**
  - `HealthService` propio en lugar de `@nestjs/terminus`: un `SELECT 1` con límite de 2 s, sin otra dependencia que revisar (las versiones nuevas de `@nestjs/*` resultaron ESM puro dos veces).
  - 503 cuando la BD no responde, para que el healthcheck de Docker falle de verdad.
- **Modificado:**
  - Al verificar con Docker se vio que Prisma devuelve el error en varias líneas con texto de depuración. Primero se agregó la prueba y luego se dejó solo la última línea.
  - Los checks encadenados con `&&` frenaron otro `import type` faltante (TS1272) antes del commit.
- **Hallazgo documentado:** `npm run stack:down` también apaga la BD, porque está en el mismo proyecto de compose. Quedó explicado en el README.
