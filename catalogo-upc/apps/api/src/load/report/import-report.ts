import { ImportRowStatus } from '../../generated/prisma/enums';

/** Respuesta de GET /load/report (MEJ-02). */
export interface ImportReport {
  summary: {
    totalRows: number;
    loaded: number;
    normalized: number;
    rejected: number;
    /** Última vez que se ejecutó la carga (UTC ISO 8601) o null si nunca se cargó. */
    lastLoadedAt: string | null;
  };
  rows: ImportReportRow[];
}

export interface ImportReportRow {
  lineNumber: number;
  sourceId: string | null;
  status: ImportRowStatus;
  reasons: string[];
  rawLine: string;
  product: { id: number; upcCode: string } | null;
}
