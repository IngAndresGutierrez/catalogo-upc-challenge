import { createSessionStore } from "@/features/auth/session";
import { env } from "./env";
import { createHttpClient } from "./http-client";

/** Store de sesión único de la app (localStorage). */
export const sessionStore = createSessionStore();

/** Cliente HTTP único: si la API rechaza el token, la sesión se descarta y el gate lleva al login. */
export const api = createHttpClient({
  baseUrl: env.apiUrl,
  jwtSecret: env.jwtSecret,
  getToken: sessionStore.getToken,
  onUnauthorized: sessionStore.signOut,
});
