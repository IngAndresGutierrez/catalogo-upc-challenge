"use client";

import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useDeleteProduct } from "../api";
import type { Product } from "../types";

interface DeleteProductDialogProps {
  product: Pick<Product, "id" | "upcCode" | "upcDescription">;
  /** Botón que abre la confirmación. */
  children: React.ReactNode;
  onDeleted?: () => void;
}

/** HU-02 CA-8: eliminar siempre pide confirmación. */
export function DeleteProductDialog({ product, children, onDeleted }: DeleteProductDialogProps) {
  const deleteProduct = useDeleteProduct();
  const name = product.upcDescription ?? `UPC ${product.upcCode}`;

  function confirm() {
    deleteProduct.mutate(product.id, {
      onSuccess: () => {
        toast.success("Producto eliminado", { description: name });
        onDeleted?.();
      },
      onError: (error) => toast.error("No se pudo eliminar el producto", { description: error.message }),
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar este producto?</AlertDialogTitle>
          <AlertDialogDescription>
            Se eliminará «{name}» (UPC {product.upcCode}) del catálogo. Esta acción no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={confirm}>
            Eliminar producto
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
