import { APIRequestContext, expect } from "@playwright/test";
import { env, USERS } from "./env";

export interface ApiProduct {
  id: number;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subcategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

/** UPC de 12 dígitos con prefijo 98: no choca con los del CSV ni entre pruebas en paralelo. */
export function uniqueUpc(): string {
  return `98${String(Date.now()).slice(-6)}${String(Math.floor(Math.random() * 10_000)).padStart(4, "0")}`;
}

export function uniqueName(prefix: string): string {
  return `${prefix} ${Math.random().toString(36).slice(2, 8)}`;
}

/** Crea un producto por la API (token en el body, PDF §7) para preparar una prueba. */
export async function createProduct(
  request: APIRequestContext,
  adminToken: string,
  overrides: Partial<ApiProduct> = {},
): Promise<ApiProduct> {
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const response = await request.post(`${env.apiUrl}/products`, {
    headers: { "X-Jwt-Secret": env.jwtSecret },
    data: {
      token: adminToken,
      upcCode: uniqueUpc(),
      upcDescription: uniqueName("Producto E2E"),
      categoryCode: "BEB",
      subcategoryCode: "BEB-JUG",
      dateAdded: now,
      updatedDate: now,
      addedBy: USERS.admin.username,
      modifiedBy: USERS.admin.username,
      ...overrides,
    },
  });
  expect(response.status(), await response.text()).toBe(201);
  return (await response.json()) as ApiProduct;
}

/** Limpieza: elimina si todavía existe (una prueba puede haberlo borrado). */
export async function deleteProductIfExists(
  request: APIRequestContext,
  adminToken: string,
  id: number,
): Promise<void> {
  const response = await request.delete(`${env.apiUrl}/products/${id}`, {
    headers: { "X-Jwt-Secret": env.jwtSecret },
    data: { token: adminToken },
  });
  expect([204, 404]).toContain(response.status());
}

export async function listProducts(request: APIRequestContext, token: string): Promise<ApiProduct[]> {
  const response = await request.get(`${env.apiUrl}/products`, {
    headers: { "X-Jwt-Secret": env.jwtSecret, Authorization: `Bearer ${token}` },
  });
  expect(response.status()).toBe(200);
  return (await response.json()) as ApiProduct[];
}
