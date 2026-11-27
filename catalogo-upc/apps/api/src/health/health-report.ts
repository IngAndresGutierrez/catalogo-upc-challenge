/** Respuesta de GET /health (HU-E2). */
export interface HealthReport {
  status: 'ok' | 'error';
  timestamp: string;
  api: { status: 'up'; uptimeSeconds: number; version: string };
  database:
    { status: 'up'; latencyMs: number } | { status: 'down'; error: string };
}

export interface HealthOptions {
  /** Tiempo máximo de espera de la BD antes de declararla caída. */
  timeoutMs: number;
  version: string;
}

export const HEALTH_OPTIONS = Symbol('HEALTH_OPTIONS');
