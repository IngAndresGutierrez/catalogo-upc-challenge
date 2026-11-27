/** Producto tal como lo devuelve la API (fechas UTC ISO 8601, UPC de 12 dígitos). */
export interface Product {
  id: number;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subcategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}
