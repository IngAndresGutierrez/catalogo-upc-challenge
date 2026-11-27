import { Locator, Page } from "@playwright/test";

/** Encabezado de las pantallas autenticadas (MEJ-03: la cuenta y el cierre de sesión están en un menú). */
export class AppShell {
  readonly header: Locator;
  readonly account: Locator;
  readonly nav: Locator;

  constructor(private readonly page: Page) {
    this.header = page.getByRole("banner");
    this.account = page.getByRole("button", { name: /^Cuenta de / });
    this.nav = page.getByRole("navigation", { name: "Principal" });
  }

  async logout() {
    await this.account.click();
    await this.page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
  }
}
