export interface RowReport {
  line: number;
  reasons: string[];
}

/** Resumen de la carga (HU-01 CA-4). */
export interface LoadSummary {
  file: string;
  totalRows: number;
  rows: { loaded: number; normalized: number; rejected: number };
  catalog: { categories: number; subcategories: number; products: number };
  users: string[];
  normalized: RowReport[];
  rejected: RowReport[];
}
