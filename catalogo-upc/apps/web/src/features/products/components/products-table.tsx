"use client";

import {
  type ColumnDef,
  type ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type PaginationState,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { EyeIcon, PencilIcon, SearchIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ariaSort, SortableHeader } from "@/components/data-table/sortable-header";
import { DataTablePagination, PAGE_SIZES } from "@/components/data-table/data-table-pagination";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Can } from "@/features/auth/components/can";
import { formatDateTime } from "@/lib/dates";
import type { Product } from "../types";
import { DeleteProductDialog } from "./delete-product-dialog";

const ALL_CATEGORIES = "all";

const displayName = (product: Product) => product.upcDescription ?? `UPC ${product.upcCode}`;

/** Búsqueda global (D-18): por descripción o por dígitos del UPC, sin distinguir mayúsculas. */
function matchesSearch(product: Product, rawTerm: string) {
  const term = rawTerm.trim().toLocaleLowerCase("es");
  return (
    product.upcCode.includes(term) ||
    (product.upcDescription ?? "").toLocaleLowerCase("es").includes(term)
  );
}

const columns: ColumnDef<Product>[] = [
  {
    id: "upcDescription",
    accessorFn: (p) => p.upcDescription ?? "",
    header: ({ column }) => <SortableHeader column={column} title="Descripción" />,
    sortingFn: "text",
    cell: ({ row }) =>
      row.original.upcDescription ?? <span className="text-muted-foreground">Sin descripción</span>,
    meta: { cellClassName: "max-w-72 truncate font-medium" },
  },
  {
    accessorKey: "upcCode",
    header: ({ column }) => <SortableHeader column={column} title="UpcCode" />,
    meta: { cellClassName: "font-mono tabular-nums" },
  },
  {
    accessorKey: "categoryCode",
    header: ({ column }) => <SortableHeader column={column} title="Categoría" />,
    filterFn: "equals",
  },
  {
    accessorKey: "subcategoryCode",
    header: ({ column }) => <SortableHeader column={column} title="Subcategoría" />,
  },
  {
    accessorKey: "dateAdded",
    header: ({ column }) => <SortableHeader column={column} title="Fecha de alta" />,
    cell: ({ getValue }) => formatDateTime(getValue<string>()),
    meta: { cellClassName: "whitespace-nowrap" },
  },
  {
    accessorKey: "updatedDate",
    header: ({ column }) => <SortableHeader column={column} title="Fecha de modificación" />,
    cell: ({ getValue }) => formatDateTime(getValue<string>()),
    meta: { cellClassName: "whitespace-nowrap" },
  },
  {
    id: "actions",
    enableSorting: false,
    header: () => <span className="sr-only">Acciones</span>,
    cell: ({ row }) => <RowActions product={row.original} />,
  },
];

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    cellClassName?: string;
  }
}

/** HU-02 CA-1 + MEJ-01: todos los productos en una tabla paginada, ordenable y filtrable (D-22). */
export function ProductsTable({ products }: { products: Product[] }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZES[0],
  });

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.categoryCode))].sort(),
    [products],
  );

  // TanStack Table v8 no es compatible con React Compiler (no se usa en este proyecto).
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: products,
    columns,
    state: { sorting, globalFilter, columnFilters, pagination },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onColumnFiltersChange: setColumnFilters,
    onPaginationChange: setPagination,
    globalFilterFn: (row, _columnId, value: string) => matchesSearch(row.original, value),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    // Se controla a mano: al eliminar un producto no se debe volver a la página 1.
    autoResetPageIndex: false,
  });

  // Si se elimina el último producto de la última página, retrocede a la página que exista.
  const pageCount = table.getPageCount();
  useEffect(() => {
    if (pageCount > 0 && pagination.pageIndex >= pageCount) {
      setPagination((p) => ({ ...p, pageIndex: pageCount - 1 }));
    }
  }, [pageCount, pagination.pageIndex]);

  const category = (columnFilters.find((f) => f.id === "categoryCode")?.value as string) ?? ALL_CATEGORIES;
  const rows = table.getRowModel().rows;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <InputGroup className="bg-card sm:max-w-sm">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Buscar productos"
            placeholder="Buscar por descripción o UPC"
            value={globalFilter}
            onChange={(event) => {
              setGlobalFilter(event.target.value);
              table.firstPage();
            }}
          />
        </InputGroup>
        <Select
          value={category}
          onValueChange={(value) => {
            setColumnFilters(value === ALL_CATEGORIES ? [] : [{ id: "categoryCode", value }]);
            table.firstPage();
          }}
        >
          <SelectTrigger aria-label="Filtrar por categoría" className="bg-card sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value={ALL_CATEGORIES}>Todas las categorías</SelectItem>
              {categories.map((code) => (
                <SelectItem key={code} value={code}>
                  {code}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {rows.length === 0 ? (
        <Empty className="border bg-card">
          <EmptyHeader>
            <EmptyTitle>Ningún producto coincide con la búsqueda</EmptyTitle>
            <EmptyDescription>Prueba con otra descripción, con los dígitos del UPC o con otra categoría.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="overflow-hidden rounded-md border bg-card">
          <Table>
            <TableCaption className="sr-only">Productos del catálogo</TableCaption>
            <TableHeader>
              {table.getHeaderGroups().map((group) => (
                <TableRow key={group.id}>
                  {group.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      aria-sort={ariaSort(header.column)}
                      className={header.column.id === "actions" ? "text-right" : undefined}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className={cell.column.columnDef.meta?.cellClassName}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <DataTablePagination table={table} />
    </div>
  );
}

/** Acciones por fila: ver para todos; editar y eliminar solo para admin (HU-04 CA-3). */
function RowActions({ product }: { product: Product }) {
  const name = displayName(product);
  return (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="icon-sm" asChild>
        <Link href={`/products/${product.id}`} aria-label={`Ver ${name}`}>
          <EyeIcon />
        </Link>
      </Button>
      <Can role="admin">
        <Button variant="ghost" size="icon-sm" asChild>
          <Link href={`/products/${product.id}/edit`} aria-label={`Editar ${name}`}>
            <PencilIcon />
          </Link>
        </Button>
        <DeleteProductDialog product={product}>
          <Button variant="ghost" size="icon-sm" aria-label={`Eliminar ${name}`}>
            <Trash2Icon />
          </Button>
        </DeleteProductDialog>
      </Can>
    </div>
  );
}
