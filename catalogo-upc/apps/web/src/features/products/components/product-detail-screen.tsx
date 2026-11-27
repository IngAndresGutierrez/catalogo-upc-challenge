"use client";

import { ArrowLeftIcon, PencilIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { UpcBarcode } from "@/components/upc/upc-barcode";
import { Can } from "@/features/auth/components/can";
import { formatDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { useProduct } from "../api";
import { DeleteProductDialog } from "./delete-product-dialog";
import { PageHeader } from "./page-header";
import { parseProductId, ProductNotFound, ProductQueryError } from "./query-states";

export function ProductDetailScreen() {
  const params = useParams<{ id: string }>();
  const id = parseProductId(params.id);
  if (id === null) return <ProductNotFound message={`El producto ${params.id} no existe`} />;
  return <ProductDetail id={id} />;
}

/** HU-02 CA-2: toda la información del producto. */
function ProductDetail({ id }: { id: number }) {
  const router = useRouter();
  const { data: product, isPending, error } = useProduct(id);

  if (error) return <ProductQueryError error={error} id={id} />;
  if (isPending) return <Skeleton className="h-80 w-full" aria-label="Cargando producto" />;

  const details = [
    { label: "UpcCode", value: <span className="font-mono tabular-nums">{product.upcCode}</span>, wide: true },
    { label: "Categoría", value: product.categoryCode },
    { label: "Subcategoría", value: product.subcategoryCode },
    { label: "Fecha de alta", value: formatDateTime(product.dateAdded) },
    { label: "Agregado por", value: product.addedBy },
    { label: "Fecha de modificación", value: formatDateTime(product.updatedDate) },
    { label: "Modificado por", value: product.modifiedBy },
  ];

  return (
    <>
      <PageHeader title={product.upcDescription ?? "Producto sin descripción"}>
        <Button variant="outline" asChild>
          <Link href="/products">
            <ArrowLeftIcon data-icon="inline-start" />
            Volver
          </Link>
        </Button>
        <Can role="admin">
          <Button variant="outline" asChild>
            <Link href={`/products/${id}/edit`}>
              <PencilIcon data-icon="inline-start" />
              Editar
            </Link>
          </Button>
          <DeleteProductDialog product={product} onDeleted={() => router.replace("/products")}>
            <Button variant="destructive">
              <Trash2Icon data-icon="inline-start" />
              Eliminar
            </Button>
          </DeleteProductDialog>
        </Can>
      </PageHeader>

      <Card>
        <CardHeader>
          <CardTitle>Información del producto</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-8 md:grid-cols-[1fr_16rem]">
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {details.map(({ label, value, wide }) => (
              <div key={label} className={cn("flex flex-col gap-1", wide && "sm:col-span-2")}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2 self-start rounded-sm border p-4">
            <UpcBarcode code={product.upcCode} className="h-20 w-full text-ink" />
            <p className="text-center font-mono text-sm tracking-[0.2em]">{product.upcCode}</p>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
