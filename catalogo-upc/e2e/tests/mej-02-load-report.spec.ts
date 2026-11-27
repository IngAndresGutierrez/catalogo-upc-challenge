import { expect, test } from "@playwright/test";
import { authFile } from "../support/env";

test.use({ storageState: authFile("manager") });

test.describe("MEJ-02 · Reporte de la carga inicial", { tag: "@mej-02" }, () => {
  test("R-4 y R-6: se llega desde el encabezado y muestra el resumen de la carga", async ({ page }) => {
    await page.goto("/products");
    await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Carga inicial" }).click();

    await expect(page).toHaveURL(/\/load-report$/);
    await expect(page.getByRole("link", { name: "Carga inicial" })).toHaveAttribute("aria-current", "page");
    const summary = page.getByRole("list", { name: "Resumen de la carga" });
    for (const [label, value] of [
      ["Filas del CSV", "120"],
      ["Cargadas", "108"],
      ["Normalizadas", "6"],
      ["Rechazadas", "6"],
    ]) {
      await expect(summary.getByRole("listitem").filter({ hasText: label })).toContainText(value);
    }
    await expect(page.getByRole("navigation", { name: "Paginación" })).toContainText("Mostrando 1–10 de 120");
  });

  test("R-5: el filtro Rechazadas muestra las 6 filas con su motivo y la línea original", async ({ page }) => {
    await page.goto("/load-report");
    await page.getByRole("radio", { name: "Rechazadas (6)" }).click();

    const rows = page.getByRole("table").getByRole("row").filter({ has: page.getByRole("cell") });
    await expect(rows).toHaveCount(6);
    const line39 = rows.filter({ hasText: "4.24E+11" });
    await expect(line39).toContainText("39");
    await expect(line39).toContainText("notación científica");
  });

  test("R-6: desde una fila normalizada se abre el producto corregido", async ({ page }) => {
    await page.goto("/load-report");
    await page.getByRole("radio", { name: "Normalizadas (6)" }).click();
    await page.getByRole("link", { name: "Ver producto 328710122691" }).click();

    await expect(page).toHaveURL(/\/products\/\d+$/);
    await expect(page.getByRole("heading", { name: "Detergente Líquido 3L" })).toBeVisible();
  });

  test("el encabezado entra en el ancho de un celular sin desplazamiento horizontal", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/load-report");
    await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
});
