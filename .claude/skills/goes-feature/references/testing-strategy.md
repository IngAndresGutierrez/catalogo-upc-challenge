# Estrategia de pruebas

## Pirámide por capa
| Nivel | Herramienta | Qué cubre | Ubicación |
|---|---|---|---|
| Unit API | Jest | services (reglas de negocio), guards, parser/normalizador del CSV, serialización de UPC y fechas | `apps/api/src/**/*.spec.ts` |
| Integración API | Jest + supertest + BD real (docker) | endpoints con códigos 200/400/401/403/404/409, carga idempotente | `apps/api/test/*.e2e-spec.ts` |
| Unit Web | Jest + Testing Library | http-client, formularios, hooks, `<Can>` | `apps/web/src/**/*.test.tsx` |
| E2E | Playwright | flujos de usuario por CA | `e2e/tests/<hu>.spec.ts` |

La integración de API usa una BD separada (`productos_upc_test`, creada por script) y `prisma migrate reset --force` antes de la suite; nunca la BD de desarrollo.

## Mapeo CA → prueba
- CA de regla de negocio o código HTTP → unit/integración API (obligatorio) + E2E si es visible en UI.
- CA de UI (tabla, formulario, confirmación, botones ocultos) → E2E (obligatorio) + unit web si hay lógica.
- Cada prueba nombra el CA: `it('HU-02 CA-4 responde 400 si falta categoryCode')`.

## Playwright
- `e2e/playwright.config.ts`: `baseURL: http://localhost:3001`, `webServer` para API (3000) y web (3001) con `reuseExistingServer: !process.env.CI`, `trace: 'on-first-retry'`, proyecto `setup` que hace login de admin y manager y guarda `storageState` (`.auth/admin.json`, `.auth/manager.json`). Como la sesión vive en localStorage, `storageState` la captura.
- `globalSetup` ejecuta la carga (`POST /load`) para garantizar datos conocidos.
- Page Objects en `e2e/pages/` (`LoginPage`, `ProductsPage`, `ProductFormPage`).
- Locators: `getByRole`, `getByLabel`, `getByText`; `data-testid` solo si no hay alternativa accesible.
- Sin `waitForTimeout`; usar aserciones web-first (`await expect(locator).toBeVisible()`).
- Datos de prueba propios por test (UPC generado único) y limpieza vía API en `afterEach` para no depender del orden.
- Pruebas de API con `request` fixture para CA de permisos (403 de manager directo a la API, HU-04 CA-4).
- Tags: `@smoke` para login + listado; `@hu-02` etc. para filtrar con `--grep`.

## Comandos documentados (README)
```bash
npm run test -w apps/api          # unit API
npm run test:e2e -w apps/api      # integración API
npm run test -w apps/web          # unit web
npm run test:e2e                  # Playwright (raíz → e2e/)
npx playwright test --grep @hu-02 # una HU
npx playwright show-report
```
