# Estándares de frontend (Next.js + shadcn/ui)

## Arquitectura por features
```
apps/web/src/
├─ app/                         # rutas: solo composición, sin lógica de negocio
│  ├─ (auth)/login/page.tsx
│  └─ (protected)/products/{page.tsx,[id]/page.tsx,new/page.tsx,[id]/edit/page.tsx}
├─ components/ui/               # generados por shadcn CLI; no se editan salvo theming
├─ components/                  # compartidos de la app (AppShell, ConfirmDialog, EmptyState)
├─ features/
│  ├─ auth/      {api.ts, session.ts, use-session.ts, login-form.tsx, schemas.ts}
│  └─ products/  {api.ts, schemas.ts, hooks/, components/{products-table.tsx, product-form.tsx, product-detail.tsx, delete-product-dialog.tsx}}
└─ lib/          {http-client.ts, dates.ts, utils.ts}
```

## Reglas
1. **Capa HTTP única** (`lib/http-client.ts`): agrega `X-Jwt-Secret`, `Authorization: Bearer` en GET, `token` en el body de escrituras, parsea el formato de error de la API a un tipo `ApiError`. Ningún componente llama `fetch` directo.
2. **Sesión**: el token vive en `localStorage` (requisito), por lo tanto las páginas protegidas son Client Components bajo un `SessionProvider` + guard que redirige a `/login`. Decodificar el rol del JWT para la UI; la autorización real la hace la API.
3. **Datos**: TanStack Query para lecturas/mutaciones (cache, invalidación del listado tras crear/editar/eliminar, estados loading/error). Claves de query centralizadas (`productKeys`).
4. **Formularios**: shadcn `Form` + react-hook-form + zod. Mensajes por campo. Errores 400/409 de la API se mapean a `setError` del campo correspondiente. Botón submit deshabilitado mientras envía.
5. **Selects dependientes** (HU-E3): al cambiar categoría, se recargan subcategorías y se limpia la subcategoría seleccionada.
6. **Composición sobre props booleanas** (skill `vercel-composition-patterns`): p. ej. `<ProductForm.Root mode="edit">` o variantes explícitas `CreateProductForm`/`EditProductForm` que comparten `ProductFields`, en lugar de `isEdit`, `isReadOnly`, `showDelete`.
7. **Permisos en UI**: componente `<Can role="admin">` para ocultar crear/editar/eliminar al manager.
8. **Acciones destructivas**: `AlertDialog` de confirmación; feedback con `sonner` (toast) tras cada mutación.
9. **Accesibilidad**: todo input con `<FormLabel>`, botones con texto o `aria-label`, foco visible, tabla con `<caption>` o encabezados. Esto además habilita locators `getByRole`/`getByLabel` en Playwright.
10. **Fechas**: mostrar en formato legible local pero enviar/recibir ISO UTC sin milisegundos (`lib/dates.ts`, probado con Jest).
11. **Estados**: cada vista cubre loading (Skeleton), vacío (EmptyState), error (Alert con mensaje de la API) y éxito.
12. **Tipos**: sin `any`; tipos del dominio en `features/<x>/schemas.ts` (inferidos de zod).
13. **Diseño**: aplicar `frontend-design` para una dirección visual intencional (tipografía, densidad de tabla de backoffice), usando los tokens de tema de shadcn (CSS variables), no colores hardcodeados.

## Pruebas del frontend
- Jest + Testing Library para: `http-client` (headers y token según método), `dates`, esquemas zod, `ProductForm` (validación de obligatorios, select dependiente), `<Can>`.
- Lo que depende del navegador completo va a Playwright.
