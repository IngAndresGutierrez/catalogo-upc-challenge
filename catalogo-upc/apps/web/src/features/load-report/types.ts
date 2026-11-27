export type ImportRowStatus = "LOADED" | "NORMALIZED" | "REJECTED";

export interface ImportReportRow {
  lineNumber: number;
  sourceId: string | null;
  status: ImportRowStatus;
  reasons: string[];
  rawLine: string;
  product: { id: number; upcCode: string } | null;
}

/** Respuesta de GET /load/report (MEJ-02). */
export interface ImportReport {
  summary: {
    totalRows: number;
    loaded: number;
    normalized: number;
    rejected: number;
    lastLoadedAt: string | null;
  };
  rows: ImportReportRow[];
}
