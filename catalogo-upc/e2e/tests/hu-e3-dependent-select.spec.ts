import { expect, test } from "@playwright/test";
import { ProductFormPage } from "../pages/product-form-page";
import { apiLogin } from "../support/api";
import { authFile, env } from "../support/env";
import { createProduct, deleteProductIfExists } from "../support/products";

test.use({ storageState: authFile("admin") });

const subcategoriesRequest = (code: string) => (r: { url(): string }) =>
  r.url() === `${env.apiUrl}/categories/${code}/subcategories`;

test.describe("HU-E3 · Selección dependiente Categoría → SubCategoría", { tag: "@hu-e3" }, () => {
  test("HU-E3 CA-1 y CA-2: al cambiar la categoría se recargan las subcategorías y se limpia la elegida", async ({
    page,
  }) => {
    await page.goto("/products/new");
    const form = new ProductFormPage(page);

    const bebRequest = page.waitForRequest(subcategoriesRequest("BEB"));
    await form.chooseCategory("BEB");
    await bebRequest;
    await form.chooseSubcategory("BEB-JUG");
    await expect(form.subcategory).toHaveText("BEB-JUG");

    const snkRequest = page.waitForRequest(subcategoriesRequest("SNK"));
    await form.chooseCategory("SNK");
    await snkRequest;

    await expect(form.subcategory).toHaveText("Elige una subcategoría");
    expect(await form.subcategoryOptions()).toEqual(["SNK-DUL", "SNK-GAL", "SNK-NUE", "SNK-PAP"]);

    await form.upcCode.fill("980000000777");
    await form.submit("Crear producto");
    await expect(form.fieldError("Selecciona una subcategoría")).toBeVisible();
  });

  test("HU-E3 CA-2: al editar, cambiar la categoría limpia la subcategoría guardada", async ({
    page,
    request,
  }) => {
    const adminToken = await apiLogin(request, "admin");
    const product = await createProduct(request, adminToken, {
      categoryCode: "LAC",
      subcategoryCode: "LAC-YOG",
    });
    try {
      await page.goto(`/products/${product.id}/edit`);
      const form = new ProductFormPage(page);
      await expect(form.subcategory).toHaveText("LAC-YOG");

      await form.chooseCategory("PAN");
      await expect(form.subcategory).toHaveText("Elige una subcategoría");
      expect(await form.subcategoryOptions()).toEqual(["PAN-DUL", "PAN-MOL", "PAN-TOR"]);
    } finally {
      await deleteProductIfExists(request, adminToken, product.id);
    }
  });
});
