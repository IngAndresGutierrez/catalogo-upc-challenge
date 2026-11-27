import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ImportReport } from "./types";

export const loadReportKeys = { all: ["load-report"] as const };

/** GET /load/report (MEJ-02). */
export function useImportReport() {
  return useQuery({ queryKey: loadReportKeys.all, queryFn: () => api.get<ImportReport>("/load/report") });
}
