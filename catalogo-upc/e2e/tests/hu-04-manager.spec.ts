import { expect, test } from "@playwright/test";
import { ProductsPage } from "../pages/products-page";
import { apiLogin } from "../support/api";
import { authFile, env, USERS } from "../support/env";
import { ApiProduct, createProduct, deleteProductIfExists } from "../support/products";

test.use({ storageState: authFile("manager") });

test.describe("HU-04 · Consulta de productos (rol manager)", { tag: "@hu-04" }, () => {
  let adminToken: string;
  let managerToken: string;
  let product: ApiProduct;

  test.beforeAll(async ({ request }) => {
    adminToken = await apiLogin(request, "admin");
    managerToken = await apiLogin(request, "manager");
    product = await createProduct(request, adminToken);
  });

  test.afterAll(async ({ request }) => {
    await deleteProductIfExists(request, adminToken, product.id);
  });

  test("HU-04 CA-1: el manager ve el listado con todas las columnas", async ({ page }) => {
    const listing = page.waitForResponse(
      (r) => r.request().method() === "GET" && r.url() === `${env.apiUrl}/products`,
    );
    const list = new ProductsPage(page);
    await list.goto();
    const products = (await (await listing).json()) as ApiProduct[];

    for (const header of ["Descripción", "UpcCode", "Categoría", "Subcategoría", "Fecha de alta", "Fecha de modificación"]) {
      await expect(page.getByRole("columnheader", { name: header, exact: true })).toBeVisible();
    }
    await expect(list.rows).toHaveCount(products.length);
    await expect(page.getByRole("banner")).toContainText("Gerencia");
  });

  test("HU-04 CA-2: el manager ve el detalle de un producto", async ({ page }) => {
    await page.goto(`/products/${product.id}`);
    await expect(page.getByRole("heading", { name: product.upcDescription! })).toBeVisible();
    await expect(page.getByRole("main")).toContainText(product.upcCode);
    await expect(page.getByRole("main")).toContainText(USERS.admin.username);
  });

  test("HU-04 CA-3: el manager no ve las opciones de crear, editar ni eliminar", async ({ page }) => {
    const list = new ProductsPage(page);
    await list.goto();
    await list.filter(product.upcDescription!);
    await expect(list.row(product.upcDescription!)).toHaveCount(1);

    await expect(list.newProduct).toHaveCount(0);
    await expect(page.getByRole("link", { name: /^Editar / })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Eliminar / })).toHaveCount(0);
    await expect(page.getByRole("link", { name: `Ver ${product.upcDescription}` })).toBeVisible();

    await page.goto(`/products/${product.id}`);
    await expect(page.getByRole("heading", { name: product.upcDescription! })).toBeVisible();
    await expect(page.getByRole("link", { name: "Editar" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Eliminar" })).toHaveCount(0);
  });

  test("HU-04 CA-3: si el manager entra por URL a crear o editar, ve un aviso y no el formulario", async ({
    page,
  }) => {
    await page.goto("/products/new");
    await expect(page.getByText("Tu rol no permite esta acción")).toBeVisible();
    await expect(page.getByLabel("UpcCode")).toHaveCount(0);

    await page.goto(`/products/${product.id}/edit`);
    await expect(page.getByText("Solo el rol administrador puede editar productos.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Guardar cambios" })).toHaveCount(0);
  });

  test("HU-04 CA-4: el manager que intenta escribir directo en la API recibe 403", async ({ request }) => {
    const secret = { "X-Jwt-Secret": env.jwtSecret };
    const payload = {
      token: managerToken,
      upcCode: product.upcCode,
      upcDescription: "Cambio no autorizado",
      categoryCode: product.categoryCode,
      subcategoryCode: product.subcategoryCode,
      dateAdded: product.dateAdded,
      updatedDate: product.updatedDate,
      addedBy: product.addedBy,
      modifiedBy: USERS.manager.username,
    };

    const attempts = [
      request.post(`${env.apiUrl}/products`, { headers: secret, data: { ...payload, upcCode: "980000000404" } }),
      request.put(`${env.apiUrl}/products/${product.id}`, { headers: secret, data: payload }),
      request.patch(`${env.apiUrl}/products/${product.id}`, { headers: secret, data: payload }),
      request.delete(`${env.apiUrl}/products/${product.id}`, { headers: secret, data: { token: managerToken } }),
      request.get(`${env.apiUrl}/products/${product.id}/delete`, {
        headers: { ...secret, Authorization: `Bearer ${managerToken}` },
      }),
    ];
    for (const response of await Promise.all(attempts)) {
      expect(response.status()).toBe(403);
    }

    const after = await request.get(`${env.apiUrl}/products/${product.id}`, {
      headers: { ...secret, Authorization: `Bearer ${managerToken}` },
    });
    expect(await after.json()).toEqual(product);
  });
});
