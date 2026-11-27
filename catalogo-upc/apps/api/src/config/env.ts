import path from 'node:path';
import { z } from 'zod';

const envSchema = z.object({
  API_PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url(),
  CSV_PATH: z.string().min(1).default('../../../data/productos.csv'),
  PASSWORD_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-f]{64}$/i, 'debe ser de 32 bytes en hex (64 caracteres)'),
  JWT_SECRET: z.string().min(16, 'debe tener al menos 16 caracteres'),
  EXPOSE_ERROR_DETAILS: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});

export type Env = z.infer<typeof envSchema>;

/** Valida las variables al arrancar: si falta algo, la API no levanta (falla rápido). */
export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map(
      (i) => `${i.path.join('.')}: ${i.message}`,
    );
    throw new Error(
      `Variables de entorno inválidas:\n- ${issues.join('\n- ')}`,
    );
  }
  return parsed.data;
}

/** El .env se versiona en la raíz del monorepo; se busca también junto a la API. */
export const ENV_FILE_PATHS = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
];
