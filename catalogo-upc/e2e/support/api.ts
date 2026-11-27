import { APIRequestContext, expect } from "@playwright/test";
import { env, USERS, UserKey } from "./env";

/** Login directo contra la API (para pruebas de contrato y para preparar datos). */
export async function apiLogin(request: APIRequestContext, user: UserKey): Promise<string> {
  const { username, password } = USERS[user];
  const response = await request.get(`${env.apiUrl}/auth/login`, {
    params: { username, password },
    headers: { "X-Jwt-Secret": env.jwtSecret },
  });
  expect(response.status()).toBe(200);
  return ((await response.json()) as { accessToken: string }).accessToken;
}

export function decodeJwt(token: string): { header: Record<string, unknown>; payload: Record<string, unknown> } {
  const [header, payload] = token
    .split(".")
    .slice(0, 2)
    .map((part) => JSON.parse(Buffer.from(part, "base64url").toString()) as Record<string, unknown>);
  return { header, payload };
}
