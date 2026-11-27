"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UpcBarcode } from "@/components/upc/upc-barcode";
import { useSession } from "../session-provider";
import { LoginForm } from "./login-form";

/** Producto real del CSV usado como etiqueta de góndola en el panel de marca. */
const SHELF_TAG = {
  description: "Bebida Energizante Sin Azúcar 473ml Pack 6",
  upc: "795106933306",
  category: "BEB · BEB-ENE",
};

export function LoginScreen() {
  const { session, signIn } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (session) router.replace("/products");
  }, [session, router]);

  return (
    <div className="grid min-h-full flex-1 lg:grid-cols-[1.1fr_1fr]">
      <section
        aria-label="Catálogo UPC"
        className="flex flex-col justify-between gap-10 bg-ink p-8 text-ink-foreground sm:p-12"
      >
        <p className="text-lg font-semibold">Catálogo UPC</p>

        <figure className="flex max-w-md flex-col gap-5">
          <div className="rounded-sm bg-card p-6 text-card-foreground shadow-[0_24px_48px_-24px_rgb(0_0_0/0.6)]">
            <p className="text-sm text-muted-foreground">{SHELF_TAG.category}</p>
            <p className="mt-1 text-lg font-medium leading-snug">{SHELF_TAG.description}</p>
            <UpcBarcode code={SHELF_TAG.upc} className="mt-6 h-24 w-full" />
            <p className="mt-2 flex justify-between font-mono text-sm tracking-[0.2em]">
              <span>{SHELF_TAG.upc[0]}</span>
              <span>{SHELF_TAG.upc.slice(1, 6)}</span>
              <span>{SHELF_TAG.upc.slice(6, 11)}</span>
              <span>{SHELF_TAG.upc[11]}</span>
            </p>
          </div>
          <figcaption className="text-balance text-2xl font-semibold leading-tight sm:text-3xl">
            Cada producto, identificado por su código UPC y ordenado por categoría.
          </figcaption>
        </figure>

        <p className="text-sm text-ink-foreground/70">
          Acceso para administración y gerencia del catálogo.
        </p>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-12">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle className="text-xl">Inicia sesión</CardTitle>
            <CardDescription>Usa tu correo y contraseña del catálogo.</CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm
              onSubmit={async (values) => {
                await signIn(values);
                router.replace("/products");
              }}
            />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
