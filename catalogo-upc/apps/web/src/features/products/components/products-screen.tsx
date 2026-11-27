"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Can } from "@/features/auth/components/can";
import { useProducts } from "../api";
import { PageHeader } from "./page-header";
import { ProductsTable } from "./products-table";
import { ProductQueryError } from "./query-states";

export function ProductsScreen() {
  const { data: products, isPending, error } = useProducts();

  return (
    <>
      <PageHeader title="Productos" description="Catálogo de productos identificados por UPC.">
        <Can role="admin">
          <Button asChild>
            <Link href="/products/new">
              <PlusIcon data-icon="inline-start" />
              Nuevo producto
            </Link>
          </Button>
        </Can>
      </PageHeader>
      {error ? (
        <ProductQueryError error={error} />
      ) : isPending ? (
        <div className="flex flex-col gap-2" aria-busy="true" aria-label="Cargando productos">
          <Skeleton className="h-9 w-80" />
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : (
        <ProductsTable products={products} />
      )}
    </>
  );
}
