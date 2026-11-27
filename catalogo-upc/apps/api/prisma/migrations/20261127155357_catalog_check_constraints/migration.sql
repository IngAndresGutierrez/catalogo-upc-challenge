-- Restricciones de dominio que Prisma no modela (D-01, D-04).

-- UPC-A: 12 dígitos como máximo (se guarda como numérico y se expone con ceros a la izquierda).
ALTER TABLE "products"
  ADD CONSTRAINT "products_upc_code_range_chk" CHECK ("upc_code" BETWEEN 0 AND 999999999999);

-- Los códigos de catálogo se normalizan a mayúsculas y no pueden quedar vacíos.
ALTER TABLE "categories"
  ADD CONSTRAINT "categories_code_format_chk" CHECK ("code" = upper(btrim("code")) AND "code" <> '');

ALTER TABLE "subcategories"
  ADD CONSTRAINT "subcategories_code_format_chk" CHECK ("code" = upper(btrim("code")) AND "code" <> '');

-- Usuarios: el username se guarda en minúsculas (login case-insensitive).
ALTER TABLE "users"
  ADD CONSTRAINT "users_username_format_chk" CHECK ("username" = lower(btrim("username")) AND "username" <> '');
