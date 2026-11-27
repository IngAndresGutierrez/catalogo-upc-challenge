"use client";

import { useParams, useRouter } from "next/navigation";
import { useMemo } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Can } from "@/features/auth/components/can";
import { Forbidden } from "@/features/auth/components/forbidden";
import { useSession } from "@/features/auth/session-provider";
import { nowIsoUtc } from "@/lib/dates";
import { useProduct, useUpcAvailability, useUpdateProduct } from "../api";
import type { ProductFormValues } from "../schemas";
import type { Product } from "../types";
import { PageHeader } from "./page-header";
import { ProductForm } from "./product-form";
import { parseProductId, ProductNotFound, ProductQueryError } from "./query-states";

export function EditProductScreen() {
  const params = useParams<{ id: string }>();
  const id = parseProductId(params.id);
  if (id === null) return <ProductNotFound message={`El producto ${params.id} no existe`} />;
  return (
    <Can role="admin" fallback={<Forbidden description="Solo el rol administrador puede editar productos." />}>
      <EditProduct id={id} />
    </Can>
  );
}

function EditProduct({ id }: { id: number }) {
  const { data: product, isPending, error } = useProduct(id);
  if (error) return <ProductQueryError error={error} id={id} />;
  if (isPending) return <Skeleton className="h-96 w-full" aria-label="Cargando producto" />;
  // key: si el producto cambia en el servidor, el formulario se reinicia con los datos nuevos.
  return <EditProductForm key={product.updatedDate} product={product} />;
}

function EditProductForm({ product }: { product: Product }) {
  const router = useRouter();
  const { session } = useSession();
  const updateProduct = useUpdateProduct(product.id);
  const isUpcTaken = useUpcAvailability(product.id);
  // HU-02 CA-7 / D-15: alta y autor originales; la modificación es ahora y de quien edita.
  const defaultValues = useMemo<ProductFormValues>(
    () => ({
      upcCode: product.upcCode,
      upcDescription: product.upcDescription ?? "",
      categoryCode: product.categoryCode,
      subcategoryCode: product.subcategoryCode,
      dateAdded: product.dateAdded,
      addedBy: product.addedBy,
      updatedDate: nowIsoUtc(),
      modifiedBy: session?.user.username ?? "",
    }),
    [product, session],
  );

  return (
    <>
      <PageHeader title="Editar producto" description={product.upcDescription ?? product.upcCode} />
      <Card>
        <CardContent>
          <ProductForm
            defaultValues={defaultValues}
            submitLabel="Guardar cambios"
            cancelHref={`/products/${product.id}`}
            isUpcTaken={isUpcTaken}
            onSubmit={async (values) => {
              await updateProduct.mutateAsync(values);
              toast.success("Producto actualizado", { description: values.upcDescription || values.upcCode });
              router.push("/products");
            }}
          />
        </CardContent>
      </Card>
    </>
  );
}
