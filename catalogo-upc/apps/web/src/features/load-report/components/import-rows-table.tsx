"use client";

import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  type PaginationState,
  useReactTable,
} from "@tanstack/react-table";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DataTablePagination, PAGE_SIZES } from "@/components/data-table/data-table-pagination";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { ImportReportRow, ImportRowStatus } from "../types";
import { StatusBadge } from "./status-badge";

type StatusFilter = "ALL" | ImportRowStatus;

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Todas" },
  { value: "LOADED", label: "Cargadas" },
  { value: "NORMALIZED", label: "Normalizadas" },
  { value: "REJECTED", label: "Rechazadas" },
];

const columns: ColumnDef<ImportReportRow>[] = [
  {
    accessorKey: "lineNumber",
    header: "Línea",
    cell: ({ getValue }) => <span className="font-mono tabular-nums">{getValue<number>()}</span>,
  },
  { accessorKey: "sourceId", header: "Id origen", cell: ({ getValue }) => getValue<string | null>() ?? "—" },
  { accessorKey: "status", header: "Estado", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  {
    accessorKey: "reasons",
    header: "Motivos",
    cell: ({ row }) =>
      row.original.reasons.length === 0 ? (
        <span className="text-muted-foreground">Sin observaciones</span>
      ) : (
        <ul className="flex max-w-md flex-col gap-1 whitespace-normal">
          {row.original.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      ),
  },
  {
    accessorKey: "rawLine",
    header: "Línea original del CSV",
    cell: ({ getValue }) => (
      <code className="block max-w-sm font-mono text-xs break-all whitespace-normal text-muted-foreground">
        {getValue<string>()}
      </code>
    ),
  },
  {
    accessorKey: "product",
    header: "Producto",
    cell: ({ row }) => {
      const product = row.original.product;
      return product ? (
        <Link
          href={`/products/${product.id}`}
          className="font-mono text-sm text-primary underline-offset-4 hover:underline"
          aria-label={`Ver producto ${product.upcCode}`}
        >
          {product.upcCode}
        </Link>
      ) : (
        <span className="text-muted-foreground">—</span>
      );
    },
  },
];

/** Filas del CSV con su estado y motivo, filtrables por estado y paginadas (MEJ-02). */
export function ImportRowsTable({ rows }: { rows: ImportReportRow[] }) {
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: PAGE_SIZES[0] });

  const counts = useMemo(() => {
    const byStatus = { ALL: rows.length, LOADED: 0, NORMALIZED: 0, REJECTED: 0 };
    for (const row of rows) byStatus[row.status] += 1;
    return byStatus;
  }, [rows]);
  const visible = useMemo(
    () => (status === "ALL" ? rows : rows.filter((r) => r.status === status)),
    [rows, status],
  );

  // TanStack Table v8 no es compatible con React Compiler (no se usa en este proyecto).
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: visible,
    columns,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
  });

  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        type="single"
        variant="outline"
        aria-label="Filtrar por estado"
        value={status}
        onValueChange={(value) => {
          if (!value) return; // siempre hay un filtro elegido
          setStatus(value as StatusFilter);
          setPagination((p) => ({ ...p, pageIndex: 0 }));
        }}
        className="flex-wrap"
      >
        {FILTERS.map(({ value, label }) => (
          <ToggleGroupItem key={value} value={value} className="px-3">
            {label} ({counts[value]})
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="overflow-x-auto rounded-md border bg-card">
        <Table>
          <TableCaption className="sr-only">Filas del CSV y su resultado en la carga</TableCaption>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
                  <TableHead key={header.id}>
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} className="align-top">
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <DataTablePagination table={table} />
    </div>
  );
}
