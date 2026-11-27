"use client";

import { AlertCircleIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/features/products/components/page-header";
import { formatDateTime } from "@/lib/dates";
import { useImportReport } from "../api";
import { ImportRowsTable } from "./import-rows-table";
import { SummaryCards } from "./summary-cards";

/** MEJ-02: qué pasó con cada fila del CSV en la carga inicial (D-01, D-23). */
export function LoadReportScreen() {
  const { data: report, isPending, error } = useImportReport();

  return (
    <>
      <PageHeader
        title="Carga inicial"
        description={
          report?.summary.lastLoadedAt
            ? `Resultado de data/productos.csv · última carga ${formatDateTime(report.summary.lastLoadedAt)}`
            : "Resultado de la carga de data/productos.csv"
        }
      />
      {error ? (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>No se pudo cargar el reporte</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : isPending ? (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Cargando reporte">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : report.summary.totalRows === 0 ? (
        <Empty className="border bg-card">
          <EmptyHeader>
            <EmptyTitle>Todavía no se ejecutó la carga inicial</EmptyTitle>
            <EmptyDescription>Ejecútala con npm run db:load o con POST /load.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <SummaryCards summary={report.summary} />
          <ImportRowsTable rows={report.rows} />
        </>
      )}
    </>
  );
}
