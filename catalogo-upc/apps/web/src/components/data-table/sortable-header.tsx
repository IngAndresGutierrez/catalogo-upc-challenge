"use client";

import type { Column } from "@tanstack/react-table";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Encabezado que ordena la columna al hacer clic (asc → desc → asc). */
export function SortableHeader<TData>({ column, title }: { column: Column<TData>; title: string }) {
  const sorted = column.getIsSorted();
  const Icon = sorted === "asc" ? ArrowUpIcon : sorted === "desc" ? ArrowDownIcon : ArrowUpDownIcon;
  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-2.5"
      onClick={() => column.toggleSorting(sorted === "asc")}
    >
      {title}
      <Icon data-icon="inline-end" aria-hidden />
    </Button>
  );
}

/** Valor de aria-sort para el <th> de una columna ordenable. */
export function ariaSort<TData>(column: Column<TData>): "ascending" | "descending" | "none" | undefined {
  if (!column.getCanSort()) return undefined;
  const sorted = column.getIsSorted();
  return sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none";
}
