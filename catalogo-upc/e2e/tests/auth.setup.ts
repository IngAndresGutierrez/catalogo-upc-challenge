import { expect, test as setup } from "@playwright/test";
import { LoginPage } from "../pages/login-page";
import { authFile, USERS, UserKey } from "../support/env";

/** Inicia sesión por la UI una vez por rol y guarda el estado (incluye localStorage). */
for (const user of Object.keys(USERS) as UserKey[]) {
  setup(`sesión de ${user}`, async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(USERS[user].username, USERS[user].password);
    await expect(page).toHaveURL(/\/products$/);
    await page.context().storageState({ path: authFile(user) });
  });
}
