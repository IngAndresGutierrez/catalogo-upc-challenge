/** Fecha actual en el formato de la API: UTC ISO 8601 sin milisegundos (PDF §4). */
export function nowIsoUtc(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

const display = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});

/** Fecha legible para tablas y detalle. Siempre en UTC, igual que en la API. */
export function formatDateTime(iso: string): string {
  return `${display.format(new Date(iso)).replace(/\./g, "")} UTC`;
}
