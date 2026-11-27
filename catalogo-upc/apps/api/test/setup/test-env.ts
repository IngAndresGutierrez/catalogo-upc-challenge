import path from 'node:path';
import { config } from 'dotenv';

/** Carga el .env de la raíz y apunta la API a la BD de pruebas (nunca a la de desarrollo). */
export function loadTestEnv(): string {
  config({ path: path.resolve(__dirname, '../../../../.env'), quiet: true });
  const testUrl = process.env.DATABASE_URL_TEST;
  if (!testUrl) throw new Error('DATABASE_URL_TEST no está definida en .env');
  process.env.DATABASE_URL = testUrl;
  return testUrl;
}
