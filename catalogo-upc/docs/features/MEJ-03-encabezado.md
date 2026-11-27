# MEJ-03 · Encabezado: menú de usuario, navegación con indicador y posición fija

**Origen:** pedido del usuario ("creo que el header también se puede mejorar"); se eligieron 3 de las 4 mejoras propuestas.
**Estado:** verificada (2026-11-27)

## Criterios
| # | Criterio | Prueba(s) | Archivo | Estado |
|---|---|---|---|---|
| H-1 | Un botón de cuenta con las iniciales y el rol abre un menú con el correo, el rol y "Cerrar sesión" | unit + e2e | `apps/web/src/features/auth/components/user-menu.test.tsx`, `e2e/tests/mej-03-header.spec.ts` | ✅ |
| H-2 | Cerrar sesión desde el menú descarta el token y vuelve al login (HU-03 CA-6 sigue en verde) | unit + e2e | ídem, `hu-03-auth.spec.ts` | ✅ |
| H-3 | La navegación muestra ícono y una línea del color primario bajo la sección activa (`aria-current="page"`) | e2e | `mej-03-header.spec.ts` | ✅ |
| H-4 | El encabezado queda visible al hacer scroll | e2e | ídem | ✅ |
| H-5 | Sigue entrando en un celular sin desplazamiento horizontal | e2e | `mej-02-load-report.spec.ts` (adaptada) | ✅ |

## Impacto en pruebas existentes
- El botón "Cerrar sesión" pasa a estar dentro del menú: el page object `AppShell` agrega `logout()`, que abre el menú y elige la opción.
- El correo ya no se ve en la barra: las pruebas lo buscan en el nombre accesible del botón de cuenta.

## Evidencia de verificación
2026-11-27, con los comandos encadenados con `&&`.

```
$ npm run lint && npm run typecheck          → OK
$ npm run test:jest                          → API 133 · Web 61 (6 nuevas del menú) · Integración 67
$ npx playwright test --repeat-each=3 -c e2e → 116 passed
  ✓ H-1 y H-2: el menú de cuenta muestra el correo y el rol, y cierra la sesión
  ✓ H-3: la sección activa queda marcada en la navegación
  ✓ H-4: el encabezado queda visible al hacer scroll
  ✓ HU-03 CA-6 (adaptada): cerrar sesión desde el menú descarta el token y vuelve al login
  ✓ (MEJ-02) el encabezado entra en el ancho de un celular sin desplazamiento horizontal
$ next build                                 → OK
```

Revisión visual con `playwright-cli`: menú abierto en escritorio, encabezado fijo con `scrollY=1500` (su borde superior queda en 0) y 390 px de ancho sin desplazamiento horizontal.

## Uso de IA
- Prompt recibido: "creo que el header también se puede mejorar".
- Herramienta: Claude Code (Opus 5.5) con `goes-feature`, `shadcn` (dropdown-menu, avatar), `frontend-design`, `playwright-cli` y superpowers (TDD, verificación).
- Decisión del usuario: menú de usuario, navegación con indicador y encabezado fijo. Se descartó el menú móvil lateral (cuarta opción propuesta).
- **Aceptado:**
  - Menú de cuenta con nombre accesible "Cuenta de <correo> (<rol>)": las pruebas y los lectores de pantalla identifican al usuario aunque el correo no esté a la vista.
  - Indicador de sección con `aria-current`, que también usan las E2E.
- **Modificado tras la revisión visual:** con el fondo al 85% se transparentaban las filas al hacer scroll; se subió al 95%.
