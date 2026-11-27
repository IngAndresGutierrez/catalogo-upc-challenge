/** Formato de fechas de la API: UTC ISO 8601 sin milisegundos, ej. 2026-01-15T14:30:00Z (PDF §4). */
export const ISO_UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

export function toIsoUtc(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}
