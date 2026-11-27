import { api } from "@/lib/api";
import { LoginValues } from "./schemas";

/** GET /auth/login?username=&password= (contrato del PDF, T-04). Ruta pública: sin token. */
export function requestAccessToken({ username, password }: LoginValues) {
  return api.get<{ accessToken: string }>("/auth/login", {
    query: { username, password },
    auth: false,
  });
}
