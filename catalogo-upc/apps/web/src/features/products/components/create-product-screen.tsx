"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Can } from "@/features/auth/components/can";
import { Forbidden } from "@/features/auth/components/forbidden";
import { useSession } from "@/features/auth/session-provider";
import { nowIsoUtc } from "@/lib/dates";
import { useCreateProduct, useUpcAvailability } from "../api";
import type { ProductFormValues } from "../schemas";
import { PageHeader } from "./page-header";
import { ProductForm } from "./product-form";

export function CreateProductScreen() {
  return (
    <Can role="admin" fallback={<Forbidden description="Solo el rol administrador puede crear productos." />}>
      <CreateProduct />
    </Can>
  );
}

function CreateProduct() {
  const router = useRouter();
  const { session } = useSession();
  const createProduct = useCreateProduct();
  const isUpcTaken = useUpcAvailability();
  // HU-02 CA-7: la auditoría se fija al abrir el formulario y se envía tal como se ve.
  const [defaultValues] = useState<ProductFormValues>(() => {
    const now = nowIsoUtc();
    const username = session?.user.username ?? "";
    return {
      upcCode: "",
      upcDescription: "",
      categoryCode: "",
      subcategoryCode: "",
      dateAdded: now,
      updatedDate: now,
      addedBy: username,
      modifiedBy: username,
    };
  });

  return (
    <>
      <PageHeader title="Nuevo producto" description="Registra un producto con su UPC y su clasificación." />
      <Card>
        <CardContent>
          <ProductForm
            defaultValues={defaultValues}
            submitLabel="Crear producto"
            isUpcTaken={isUpcTaken}
            onSubmit={async (values) => {
              const product = await createProduct.mutateAsync(values);
              toast.success("Producto creado", { description: product.upcDescription ?? product.upcCode });
              router.push("/products");
            }}
          />
        </CardContent>
      </Card>
    </>
  );
}
