import { expect, Page, test } from "@playwright/test";
import { ProductsPage } from "../pages/products-page";
import { authFile, env } from "../support/env";
import type { ApiProduct } from "../support/products";

test.use({ storageState: authFile("manager") });

/** Abre el listado y devuelve los productos que recibió la propia página. */
async function openList(page: Page) {
  const listing = page.waitForResponse(
    (r) => r.request().method() === "GET" && r.url() === `${env.apiUrl}/products`,
  );
  const list = new ProductsPage(page);
  await list.goto();
  return { list, products: (await (await listing).json()) as ApiProduct[] };
}

test.describe("MEJ-01 · Tabla de datos con paginación", { tag: "@mej-01" }, () => {
  test("M-1 y M-2: pagina de 10 en 10 y navega hasta la última página", async ({ page }) => {
    const { list, products } = await openList(page);
    const total = products.length;
    const lastPage = Math.ceil(total / 10);

    await expect(list.rows).toHaveCount(10);
    await expect(list.pagination).toContainText(`Mostrando 1–10 de ${total}`);
    await expect(page.getByRole("button", { name: "Página anterior" })).toBeDisabled();

    await page.getByRole("button", { name: "Página siguiente" }).click();
    await expect(list.pagination).toContainText(`Mostrando 11–20 de ${total}`);

    await page.getByRole("button", { name: "Última página" }).click();
    await expect(list.pagination).toContainText(`Página ${lastPage} de ${lastPage}`);
    await expect(list.rows).toHaveCount(total - (lastPage - 1) * 10);
    await expect(page.getByRole("button", { name: "Página siguiente" })).toBeDisabled();
  });

  test("M-4: ordena por UpcCode de mayor a menor", async ({ page }) => {
    const { list, products } = await openList(page);
    const header = page.getByRole("columnheader", { name: "UpcCode" });

    await header.getByRole("button").click();
    await expect(header).toHaveAttribute("aria-sort", "ascending");
    await header.getByRole("button").click();
    await expect(header).toHaveAttribute("aria-sort", "descending");

    const highest = products.map((p) => p.upcCode).sort().at(-1)!;
    await expect(list.rows.first()).toContainText(highest);
  });

  test("M-5: el filtro por categoría y la búsqueda actúan sobre todo el catálogo", async ({ page }) => {
    const { list, products } = await openList(page);

    await page.getByRole("button", { name: "Última página" }).click();
    await page.getByRole("combobox", { name: "Filtrar por categoría" }).click();
    await page.getByRole("option", { name: "LAC", exact: true }).click();
    const lac = products.filter((p) => p.categoryCode === "LAC").length;
    await expect(list.pagination).toContainText(`Mostrando 1–${Math.min(10, lac)} de ${lac}`);
    for (const row of await list.rows.all()) await expect(row).toContainText("LAC");

    await list.filter("Leche");
    const milks = products.filter(
      (p) => p.categoryCode === "LAC" && (p.upcDescription ?? "").includes("Leche"),
    ).length;
    await expect(list.pagination).toContainText(`de ${milks}`);
  });
});
