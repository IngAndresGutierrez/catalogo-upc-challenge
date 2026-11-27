import { expect, Request, test } from "@playwright/test";
import { ProductFormPage } from "../pages/product-form-page";
import { ProductsPage } from "../pages/products-page";
import { apiLogin } from "../support/api";
import { authFile, env, SESSION_STORAGE_KEY, USERS } from "../support/env";
import {
  ApiProduct,
  createProduct,
  deleteProductIfExists,
  uniqueName,
  uniqueUpc,
} from "../support/products";

test.use({ storageState: authFile("admin") });

/** Escrituras de productos que salen del navegador hacia la API. */
const isProductWrite = (r: Request, method: string) =>
  r.method() === method && r.url().startsWith(`${env.apiUrl}/products`);

test.describe("HU-02 · Gestión de productos", { tag: "@hu-02" }, () => {
  let adminToken: string;
  const created: number[] = [];

  test.beforeAll(async ({ request }) => {
    adminToken = await apiLogin(request, "admin");
  });

  test.afterEach(async ({ request }) => {
    while (created.length) await deleteProductIfExists(request, adminToken, created.pop()!);
  });

  const seed = async (request: Parameters<typeof createProduct>[0], overrides: Partial<ApiProduct> = {}) => {
    const product = await createProduct(request, adminToken, overrides);
    created.push(product.id);
    return product;
  };

  test("HU-02 CA-1: la tabla muestra todos los productos con sus columnas", async ({ page }) => {
    // Se compara con la respuesta que recibió la página: otras pruebas en paralelo crean productos.
    const listing = page.waitForResponse(
      (r) => r.request().method() === "GET" && r.url() === `${env.apiUrl}/products`,
    );
    const list = new ProductsPage(page);
    await list.goto();
    const products = (await (await listing).json()) as ApiProduct[];
    expect(products.length).toBeGreaterThanOrEqual(114);

    for (const header of [
      "Descripción",
      "UpcCode",
      "Categoría",
      "Subcategoría",
      "Fecha de alta",
      "Fecha de modificación",
    ]) {
      await expect(page.getByRole("columnheader", { name: header, exact: true })).toBeVisible();
    }
    // MEJ-01: la tabla pagina; están todos los productos y se recorren hasta la última página.
    await list.expectTotal(products.length);
    await expect(list.rows).toHaveCount(10);
    await page.getByRole("button", { name: "Última página" }).click();
    await expect(list.pagination).toContainText(`–${products.length} de ${products.length}`);

    const water = await list.find("010433218194");
    await expect(water).toContainText("Agua Mineral 1.5L");
    await expect(water).toContainText("BEB-AGU");
    await expect(water).toContainText("10 mar 2026, 15:20 UTC");
  });

  test("HU-02 CA-2: el detalle muestra toda la información del producto", async ({ page, request }) => {
    const product = await seed(request);
    await page.goto(`/products/${product.id}`);

    await expect(page.getByRole("heading", { name: product.upcDescription! })).toBeVisible();
    const main = page.getByRole("main");
    for (const value of [
      product.upcCode,
      product.categoryCode,
      product.subcategoryCode,
      USERS.admin.username,
    ]) {
      await expect(main).toContainText(value);
    }
    await expect(page.getByRole("img", { name: `Código de barras UPC ${product.upcCode}` })).toBeVisible();
  });

  test("HU-02 CA-3: un id que no existe muestra un mensaje claro (y la API responde 404)", async ({
    page,
    request,
  }) => {
    await page.goto("/products/999999");
    await expect(page.getByText("El producto 999999 no existe")).toBeVisible();

    await page.goto("/products/999999/edit");
    await expect(page.getByText("El producto 999999 no existe")).toBeVisible();

    const headers = { "X-Jwt-Secret": env.jwtSecret };
    const del = await request.delete(`${env.apiUrl}/products/999999`, {
      headers,
      data: { token: adminToken },
    });
    expect(del.status()).toBe(404);
    expect((await del.json()).message).toBe("El producto 999999 no existe");
  });

  test.describe("formulario", () => {
    test("HU-02 CA-4: sin upcCode, categoría ni subcategoría no se guarda y se indica cada campo", async ({
      page,
    }) => {
      const posts: Request[] = [];
      page.on("request", (r) => isProductWrite(r, "POST") && posts.push(r));
      await page.goto("/products/new");
      const form = new ProductFormPage(page);
      await form.submit("Crear producto");

      await expect(form.fieldError("Ingresa el UpcCode")).toBeVisible();
      await expect(form.fieldError("Selecciona una categoría")).toBeVisible();
      await expect(form.fieldError("Selecciona una subcategoría")).toBeVisible();
      expect(posts).toHaveLength(0);
    });

    test("HU-02 CA-5: un UpcCode existente no se envía; el Front revisa el listado completo", async ({
      page,
    }) => {
      const posts: Request[] = [];
      page.on("request", (r) => isProductWrite(r, "POST") && posts.push(r));
      await page.goto("/products/new");
      const form = new ProductFormPage(page);

      await form.upcCode.fill("795106933306");
      await form.chooseCategory("BEB");
      await form.chooseSubcategory("BEB-ENE");
      const listing = page.waitForRequest(
        (r) => r.method() === "GET" && r.url() === `${env.apiUrl}/products`,
      );
      await form.submit("Crear producto");

      await listing;
      await expect(form.fieldError("El UpcCode 795106933306 ya existe en el catálogo")).toBeVisible();
      expect(posts).toHaveLength(0);
    });

    test("HU-02 CA-6: las subcategorías corresponden a la categoría elegida", async ({ page, request }) => {
      await page.goto("/products/new");
      const form = new ProductFormPage(page);
      await expect(form.subcategory).toBeDisabled();

      await form.chooseCategory("LAC");
      expect(await form.subcategoryOptions()).toEqual(["LAC-LEC", "LAC-QUE", "LAC-YOG"]);

      await form.chooseCategory("PAN");
      expect(await form.subcategoryOptions()).toEqual(["PAN-DUL", "PAN-MOL", "PAN-TOR"]);

      const mismatch = await request.post(`${env.apiUrl}/products`, {
        headers: { "X-Jwt-Secret": env.jwtSecret },
        data: {
          token: adminToken,
          upcCode: uniqueUpc(),
          categoryCode: "BEB",
          subcategoryCode: "LAC-LEC",
          dateAdded: "2026-11-27T10:00:00Z",
          updatedDate: "2026-11-27T10:00:00Z",
          addedBy: USERS.admin.username,
          modifiedBy: USERS.admin.username,
        },
      });
      expect(mismatch.status()).toBe(400);
    });

    test("HU-02 CA-7 y CA-9: al crear se envía la auditoría visible y el token en el body; hay confirmación y el listado se actualiza", async ({
      page,
    }) => {
      const upc = uniqueUpc();
      const name = uniqueName("Alta E2E");
      await page.goto("/products/new");
      const form = new ProductFormPage(page);
      const visible = {
        dateAdded: await form.audit("Fecha de alta").inputValue(),
        addedBy: await form.audit("Agregado por").inputValue(),
        updatedDate: await form.audit("Fecha de modificación").inputValue(),
        modifiedBy: await form.audit("Modificado por").inputValue(),
      };
      expect(visible.addedBy).toBe(USERS.admin.username);
      expect(visible.dateAdded).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);

      await form.upcCode.fill(upc);
      await form.description.fill(name);
      await form.chooseCategory("SNK");
      await form.chooseSubcategory("SNK-GAL");
      const post = page.waitForRequest((r) => isProductWrite(r, "POST"));
      await form.submit("Crear producto");

      const request = await post;
      const body = request.postDataJSON() as Record<string, string>;
      const token = await page.evaluate((key) => localStorage.getItem(key), SESSION_STORAGE_KEY);
      expect(body).toEqual({
        upcCode: upc,
        upcDescription: name,
        categoryCode: "SNK",
        subcategoryCode: "SNK-GAL",
        ...visible,
        token,
      });
      expect(request.headers().authorization).toBeUndefined();
      const product = (await (await request.response())!.json()) as ApiProduct;
      created.push(product.id);

      await expect(page.getByText("Producto creado")).toBeVisible();
      await expect(page).toHaveURL(/\/products$/);
      await expect(await new ProductsPage(page).find(upc)).toContainText(name);
    });

    test("HU-02 CA-7 y CA-9: al editar se conserva el alta, se registra la modificación y el token va en el body", async ({
      page,
      request,
    }) => {
      const product = await seed(request, { dateAdded: "2026-01-15T14:30:00Z", updatedDate: "2026-01-15T14:30:00Z" });
      const newName = uniqueName("Editado E2E");
      await page.goto(`/products/${product.id}/edit`);
      const form = new ProductFormPage(page);

      await expect(form.audit("Fecha de alta")).toHaveValue("2026-01-15T14:30:00Z");
      const updatedDate = await form.audit("Fecha de modificación").inputValue();
      expect(updatedDate > "2026-01-15T14:30:00Z").toBe(true);

      await form.description.fill(newName);
      const put = page.waitForRequest((r) => isProductWrite(r, "PUT"));
      await form.submit("Guardar cambios");

      const body = (await put).postDataJSON() as Record<string, string>;
      expect(body).toMatchObject({
        upcCode: product.upcCode,
        upcDescription: newName,
        dateAdded: "2026-01-15T14:30:00Z",
        addedBy: USERS.admin.username,
        updatedDate,
        modifiedBy: USERS.admin.username,
      });
      expect(body.token).toBeTruthy();

      await expect(page.getByText("Producto actualizado")).toBeVisible();
      await expect(await new ProductsPage(page).find(product.upcCode)).toContainText(newName);
    });
  });

  test("HU-02 CA-8 y CA-9: eliminar pide confirmación y el producto desaparece del listado", async ({
    page,
    request,
  }) => {
    const product = await seed(request);
    const name = product.upcDescription!;
    const list = new ProductsPage(page);
    await list.goto();
    await list.filter(name);
    await expect(list.row(name)).toHaveCount(1);

    await list.deleteButton(name).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText(`Se eliminará «${name}»`);
    await dialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(list.row(name)).toHaveCount(1);

    await list.deleteButton(name).click();
    const del = page.waitForRequest((r) => isProductWrite(r, "DELETE"));
    await dialog.getByRole("button", { name: "Eliminar producto" }).click();

    const deleteRequest = await del;
    expect(deleteRequest.url()).toBe(`${env.apiUrl}/products/${product.id}`);
    expect(deleteRequest.postDataJSON()).toEqual({
      token: await page.evaluate((key) => localStorage.getItem(key), SESSION_STORAGE_KEY),
    });
    await expect(page.getByText("Producto eliminado")).toBeVisible();
    await expect(list.row(name)).toHaveCount(0);
  });

  test("D-14: el contrato GET /products/:id/delete del PDF también elimina (token Bearer)", async ({
    request,
  }) => {
    const product = await seed(request);
    const response = await request.get(`${env.apiUrl}/products/${product.id}/delete`, {
      headers: { "X-Jwt-Secret": env.jwtSecret, Authorization: `Bearer ${adminToken}` },
    });
    expect(response.status()).toBe(204);
  });
});
