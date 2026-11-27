import { AlertCircleIcon, PackageSearchIcon } from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ApiError } from "@/lib/http-client";

/** HU-02 CA-3: un producto que no existe muestra un mensaje claro, no un error genérico. */
export function ProductNotFound({ message }: { message: string }) {
  return (
    <Empty className="border bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <PackageSearchIcon />
        </EmptyMedia>
        <EmptyTitle>{message}</EmptyTitle>
        <EmptyDescription>Puede que se haya eliminado o que el enlace sea incorrecto.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" asChild>
          <Link href="/products">Volver al catálogo</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

/** Error al consultar: 404 como "no existe"; el resto, con el mensaje de la API (HU-02 CA-10). */
export function ProductQueryError({ error, id }: { error: Error; id?: number }) {
  if (error instanceof ApiError && error.status === 404) {
    return <ProductNotFound message={error.message || `El producto ${id} no existe`} />;
  }
  return (
    <Alert variant="destructive">
      <AlertCircleIcon />
      <AlertTitle>No se pudo cargar la información</AlertTitle>
      <AlertDescription>{error.message}</AlertDescription>
    </Alert>
  );
}

/** Ids de la URL: solo enteros positivos; cualquier otra cosa se trata como inexistente. */
export function parseProductId(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value && /^\d+$/.test(value) && Number(value) > 0 ? Number(value) : null;
}
