import { Locator, Page } from "@playwright/test";

/** Encabezado de las pantallas autenticadas. */
export class AppShell {
  readonly header: Locator;
  readonly logout: Locator;

  constructor(page: Page) {
    this.header = page.getByRole("banner");
    this.logout = page.getByRole("button", { name: "Cerrar sesión" });
  }
}
