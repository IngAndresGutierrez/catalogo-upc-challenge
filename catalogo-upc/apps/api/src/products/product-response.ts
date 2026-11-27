/** Representación pública de un producto (nombre en la API: upcDescription, PDF §4). */
export interface ProductResponse {
  id: number;
  /** Siempre 12 dígitos, con ceros a la izquierda (D-04). */
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subcategoryCode: string;
  /** UTC ISO 8601, ej. 2026-01-15T14:30:00Z. */
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}
