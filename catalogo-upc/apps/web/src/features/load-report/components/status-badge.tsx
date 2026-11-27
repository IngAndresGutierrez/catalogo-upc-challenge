import { Badge } from "@/components/ui/badge";
import type { ImportRowStatus } from "../types";

export const STATUS_LABEL: Record<ImportRowStatus, string> = {
  LOADED: "Cargada",
  NORMALIZED: "Normalizada",
  REJECTED: "Rechazada",
};

const VARIANT = {
  LOADED: "secondary",
  NORMALIZED: "outline",
  REJECTED: "destructive",
} as const satisfies Record<ImportRowStatus, React.ComponentProps<typeof Badge>["variant"]>;

export function StatusBadge({ status }: { status: ImportRowStatus }) {
  return <Badge variant={VARIANT[status]}>{STATUS_LABEL[status]}</Badge>;
}
