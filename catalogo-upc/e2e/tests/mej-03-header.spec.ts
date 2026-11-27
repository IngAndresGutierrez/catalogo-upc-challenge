import { expect, test } from "@playwright/test";
import { AppShell } from "../pages/app-shell";
import { authFile, SESSION_STORAGE_KEY, USERS } from "../support/env";

test.use({ storageState: authFile("admin") });

test.describe("MEJ-03 · Encabezado", { tag: "@mej-03" }, () => {
  test("H-1 y H-2: el menú de cuenta muestra el correo y el rol, y cierra la sesión", async ({ page }) => {
    await page.goto("/products");
    const shell = new AppShell(page);
    await expect(shell.account).toContainText("AD");
    await expect(shell.account).toContainText("Administrador");

    await shell.account.click();
    const menu = page.getByRole("menu");
    await expect(menu).toContainText(USERS.admin.username);
    await expect(menu).toContainText("Administrador");

    await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate((key) => localStorage.getItem(key), SESSION_STORAGE_KEY)).toBeNull();
  });

  test("H-3: la sección activa queda marcada en la navegación", async ({ page }) => {
    await page.goto("/products");
    const nav = new AppShell(page).nav;
    await expect(nav.getByRole("link", { name: "Productos" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Carga inicial" })).not.toHaveAttribute("aria-current");

    await nav.getByRole("link", { name: "Carga inicial" }).click();
    await expect(nav.getByRole("link", { name: "Carga inicial" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Productos" })).not.toHaveAttribute("aria-current");
  });

  test("H-4: el encabezado queda visible al hacer scroll", async ({ page }) => {
    await page.goto("/products");
    await page.getByRole("combobox", { name: "Filas por página" }).click();
    await page.getByRole("option", { name: "50" }).click();
    await page.mouse.wheel(0, 2000);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

    const shell = new AppShell(page);
    await expect(shell.header).toBeInViewport();
    expect((await shell.header.boundingBox())!.y).toBe(0);
  });
});
