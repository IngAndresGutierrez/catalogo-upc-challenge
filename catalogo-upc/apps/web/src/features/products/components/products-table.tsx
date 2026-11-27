"use client";

import { EyeIcon, PencilIcon, SearchIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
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

function matches(product: Product, term: string) {
  return (
    product.upcCode.includes(term) ||
    (product.upcDescription ?? "").toLocaleLowerCase("es").includes(term)
  );
}

/** HU-02 CA-1: todos los productos con sus columnas; filtro en el cliente (D-18). */
export function ProductsTable({ products }: { products: Product[] }) {
  const [query, setQuery] = useState("");
  const term = useDeferredValue(query.trim().toLocaleLowerCase("es"));
  const visible = useMemo(
    () => (term ? products.filter((p) => matches(p, term)) : products),
    [products, term],
  );

  return (
    <div className="flex flex-col gap-4">
      <InputGroup className="max-w-sm bg-card">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          aria-label="Buscar productos"
          placeholder="Buscar por descripción o UPC"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </InputGroup>

      {visible.length === 0 ? (
        <Empty className="border bg-card">
          <EmptyHeader>
            <EmptyTitle>Ningún producto coincide con «{query}»</EmptyTitle>
            <EmptyDescription>Prueba con otra descripción o con los dígitos del UPC.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="overflow-hidden rounded-md border bg-card">
          <Table>
            <TableCaption className="sr-only">Productos del catálogo</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Descripción</TableHead>
                <TableHead>UpcCode</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead>Subcategoría</TableHead>
                <TableHead>Fecha de alta</TableHead>
                <TableHead>Fecha de modificación</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((product) => {
                const name = product.upcDescription ?? `UPC ${product.upcCode}`;
                return (
                  <TableRow key={product.id}>
                    <TableCell className="max-w-72 truncate font-medium">
                      {product.upcDescription ?? (
                        <span className="text-muted-foreground">Sin descripción</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono tabular-nums">{product.upcCode}</TableCell>
                    <TableCell>{product.categoryCode}</TableCell>
                    <TableCell>{product.subcategoryCode}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateTime(product.dateAdded)}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateTime(product.updatedDate)}</TableCell>
                    <TableCell>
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
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {visible.length === products.length
          ? `${products.length} productos`
          : `${visible.length} de ${products.length} productos`}
      </p>
    </div>
  );
}
