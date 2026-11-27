# MEJ-03 · Encabezado: menú de usuario, navegación con indicador y posición fija

**Origen:** pedido del usuario ("creo que el header también se puede mejorar"); se eligieron 3 de las 4 mejoras propuestas.
**Estado:** spec

## Criterios
| # | Criterio | Prueba(s) | Archivo | Estado |
|---|---|---|---|---|
| H-1 | Un botón de cuenta con las iniciales y el rol abre un menú con el correo, el rol y "Cerrar sesión" | unit + e2e | `apps/web/src/features/auth/components/user-menu.test.tsx`, `e2e/tests/mej-03-header.spec.ts` | ⬜ |
| H-2 | Cerrar sesión desde el menú descarta el token y vuelve al login (HU-03 CA-6 sigue en verde) | unit + e2e | ídem, `hu-03-auth.spec.ts` | ⬜ |
| H-3 | La navegación muestra ícono y una línea del color primario bajo la sección activa (`aria-current="page"`) | e2e | `mej-03-header.spec.ts` | ⬜ |
| H-4 | El encabezado queda visible al hacer scroll | e2e | ídem | ⬜ |
| H-5 | Sigue entrando en un celular sin desplazamiento horizontal | e2e | `mej-02-load-report.spec.ts` (adaptada) | ⬜ |

## Impacto en pruebas existentes
- El botón "Cerrar sesión" pasa a estar dentro del menú: el page object `AppShell` agrega `logout()`, que abre el menú y elige la opción.
- El correo ya no se ve en la barra: las pruebas lo buscan en el nombre accesible del botón de cuenta.

## Evidencia de verificación
_(pendiente)_

## Uso de IA
- Prompt recibido: "creo que el header también se puede mejorar".
- Aceptado / modificado / descartado: _(al cierre)_
