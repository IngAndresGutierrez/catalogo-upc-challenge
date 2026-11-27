import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ImportReport } from "../types";

/** Resumen de la carga: total del CSV y su reparto por estado. */
export function SummaryCards({ summary }: { summary: ImportReport["summary"] }) {
  const items = [
    { label: "Filas del CSV", value: summary.totalRows, help: "Todas quedan registradas tal como vienen" },
    { label: "Cargadas", value: summary.loaded, help: "Pasaron al catálogo sin cambios" },
    { label: "Normalizadas", value: summary.normalized, help: "Se corrigieron y pasaron al catálogo" },
    { label: "Rechazadas", value: summary.rejected, help: "No cumplen las reglas del catálogo" },
  ];
  return (
    <ul aria-label="Resumen de la carga" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(({ label, value, help }) => (
        <li key={label}>
          <Card className="h-full">
            <CardHeader>
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-3xl tabular-nums">{value}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{help}</CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
