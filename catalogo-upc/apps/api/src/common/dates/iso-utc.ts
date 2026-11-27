/** Formato de fechas de la API: UTC ISO 8601 sin milisegundos, ej. 2026-01-15T14:30:00Z (PDF §4). */
export const ISO_UTC_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

export function toIsoUtc(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** true si el texto tiene el formato exacto y representa una fecha real (rechaza 30 de febrero). */
export function isIsoUtc(value: string): boolean {
  if (!ISO_UTC_PATTERN.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && toIsoUtc(date) === value;
}
