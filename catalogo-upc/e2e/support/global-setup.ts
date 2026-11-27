import { request } from "@playwright/test";
import { env } from "./env";

/** Garantiza el catálogo y los usuarios sembrados antes de la suite (POST /load es idempotente). */
export default async function globalSetup(): Promise<void> {
  const api = await request.newContext();
  const response = await api.post(`${env.apiUrl}/load`);
  if (!response.ok()) {
    throw new Error(`POST /load falló (${response.status()}). ¿Está arriba la BD? npm run db:up`);
  }
  await api.dispose();
}
