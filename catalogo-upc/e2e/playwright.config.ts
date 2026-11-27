import { defineConfig, devices } from "@playwright/test";
import { env } from "./support/env";

const root = "..";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  globalSetup: "./support/global-setup.ts",
  use: {
    baseURL: env.webUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    locale: "es-ES",
    timezoneId: "UTC",
  },
  projects: [
    { name: "setup", testMatch: /.*\.setup\.ts/ },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },
  ],
  // La BD se levanta aparte (npm run db:up); Playwright arranca API y web si no están corriendo.
  webServer: [
    {
      command: "npm run build -w apps/api && npm run start:prod -w apps/api",
      cwd: root,
      url: `${env.apiUrl}/categories`, // 401 sin token = API arriba
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: "npm run dev -w apps/web",
      cwd: root,
      url: `${env.webUrl}/login`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
