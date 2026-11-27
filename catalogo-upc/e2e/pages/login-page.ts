import { expect, Locator, Page } from "@playwright/test";

export class LoginPage {
  readonly username: Locator;
  readonly password: Locator;
  readonly submit: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.username = page.getByLabel("Usuario");
    this.password = page.getByLabel("Contraseña");
    this.submit = page.getByRole("button", { name: "Iniciar sesión" });
    this.error = page.getByRole("alert").filter({ hasText: "No pudimos iniciar tu sesión" });
  }

  async goto() {
    await this.page.goto("/login");
    await expect(this.submit).toBeVisible();
  }

  async login(username: string, password: string) {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }
}
