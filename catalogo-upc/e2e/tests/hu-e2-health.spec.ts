import { expect, test } from "@playwright/test";
import { env } from "../support/env";

test.describe("HU-E2 · Monitoreo de salud", { tag: "@hu-e2" }, () => {
  test("HU-E2 CA-1: GET /health reporta el estado de la API y de la BD sin credenciales", async ({
    request,
  }) => {
    const response = await request.get(`${env.apiUrl}/health`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({
      status: "ok",
      api: { status: "up" },
      database: { status: "up" },
    });
    expect(body.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    expect(typeof body.database.latencyMs).toBe("number");
  });
});
