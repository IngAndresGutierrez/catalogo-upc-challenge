import { expect, test } from "@playwright/test";
import { AppShell } from "../pages/app-shell";
import { LoginPage } from "../pages/login-page";
import { apiLogin, decodeJwt } from "../support/api";
import { authFile, env, SESSION_STORAGE_KEY, USERS } from "../support/env";

test.describe("HU-03 · Autenticación", { tag: "@hu-03" }, () => {
  test.describe("contrato de la API", () => {
    test("HU-03 CA-1: GET /auth/login con X-Jwt-Secret devuelve { accessToken } HS256 con el rol", async ({
      request,
    }) => {
      const token = await apiLogin(request, "manager");
      const { header, payload } = decodeJwt(token);
      expect(header.alg).toBe("HS256");
      expect(payload).toMatchObject({ username: USERS.manager.username, role: "manager" });
      expect(payload.exp).toBeUndefined();
    });

    test("HU-03 CA-3: categorías sin token o con token inválido → 401", async ({ request }) => {
      const secret = { "X-Jwt-Secret": env.jwtSecret };
      const withoutToken = await request.get(`${env.apiUrl}/categories`, { headers: secret });
      expect(withoutToken.status()).toBe(401);

      const invalid = await request.get(`${env.apiUrl}/categories`, {
        headers: { ...secret, Authorization: "Bearer no-es-un-jwt" },
      });
      expect(invalid.status()).toBe(401);
    });
  });

  test.describe("pantalla de login", () => {
    test.beforeEach(async ({ page }) => {
      await new LoginPage(page).goto();
    });

    test("HU-03 CA-2: contraseña incorrecta → mensaje que indica que la contraseña es incorrecta", async ({
      page,
    }) => {
      const login = new LoginPage(page);
      await login.login(USERS.admin.username, "incorrecta");
      await expect(login.error).toContainText("La contraseña es incorrecta");
      await expect(page).toHaveURL(/\/login$/);
    });

    test("HU-03 CA-2: usuario inexistente → mensaje que indica que el usuario no existe", async ({
      page,
    }) => {
      const login = new LoginPage(page);
      await login.login("nadie@prueba.local", "Admin123!");
      await expect(login.error).toContainText("El usuario nadie@prueba.local no existe");
    });

    test("el formulario no se envía sin usuario ni contraseña", async ({ page }) => {
      const login = new LoginPage(page);
      let loginRequests = 0;
      page.on("request", (r) => r.url().includes("/auth/login") && loginRequests++);
      await login.submit.click();
      await expect(page.getByText("Ingresa tu usuario")).toBeVisible();
      await expect(page.getByText("Ingresa tu contraseña")).toBeVisible();
      expect(loginRequests).toBe(0);
    });

    test("HU-03 CA-4: al iniciar sesión el token queda en localStorage, accedo al catálogo y cada petición lleva token y X-Jwt-Secret", async ({
      page,
    }) => {
      const login = new LoginPage(page);
      const loginRequest = page.waitForRequest((r) => r.url().includes("/auth/login"));
      const productsRequest = page.waitForRequest((r) => r.url() === `${env.apiUrl}/products`);

      await login.login(USERS.admin.username, USERS.admin.password);

      expect((await loginRequest).headers()["x-jwt-secret"]).toBe(env.jwtSecret);
      await expect(page).toHaveURL(/\/products$/);
      await expect(page.getByRole("heading", { name: "Productos", exact: true })).toBeVisible();

      const token = await page.evaluate((key) => localStorage.getItem(key), SESSION_STORAGE_KEY);
      expect(token).toBeTruthy();
      expect(decodeJwt(token!).payload.role).toBe("admin");

      const headers = (await productsRequest).headers();
      expect(headers["x-jwt-secret"]).toBe(env.jwtSecret);
      expect(headers.authorization).toBe(`Bearer ${token}`);
      await expect(page.getByRole("table")).toBeVisible();
    });
  });

  test.describe("con sesión iniciada", () => {
    test.use({ storageState: authFile("admin") });

    test("HU-03 CA-4: la sesión se mantiene al recargar", async ({ page }) => {
      await page.goto("/products");
      await page.reload();
      await expect(page).toHaveURL(/\/products$/);
      await expect(new AppShell(page).account).toHaveAccessibleName(
        `Cuenta de ${USERS.admin.username} (Administrador)`,
      );
    });

    test("HU-03 CA-6: al cerrar sesión se descarta el token y vuelvo al login", async ({ page }) => {
      await page.goto("/products");
      await new AppShell(page).logout();

      await expect(page).toHaveURL(/\/login$/);
      const token = await page.evaluate((key) => localStorage.getItem(key), SESSION_STORAGE_KEY);
      expect(token).toBeNull();

      await page.goto("/products");
      await expect(page).toHaveURL(/\/login$/);
    });
  });

  test.describe("rol manager", () => {
    test.use({ storageState: authFile("manager") });

    test("el encabezado muestra el usuario y su rol", async ({ page }) => {
      await page.goto("/products");
      const shell = new AppShell(page);
      await expect(shell.account).toHaveAccessibleName(`Cuenta de ${USERS.manager.username} (Gerencia)`);
      await expect(shell.header).toContainText("Gerencia");
    });
  });

  test("sin sesión, una ruta protegida lleva al login", async ({ page }) => {
    await page.goto("/products");
    await expect(page).toHaveURL(/\/login$/);
  });
});
