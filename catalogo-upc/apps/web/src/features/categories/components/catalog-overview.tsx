"use client";

import { AlertCircleIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories } from "../api";

/** Resumen del catálogo para la sesión iniciada (la tabla de productos se agrega en HU-02). */
export function CatalogOverview() {
  const { data: categories, isPending, error } = useCategories();

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Catálogo de productos</h1>
        <p className="text-muted-foreground">Productos organizados por categoría y subcategoría.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Categorías</CardTitle>
          <CardDescription>
            {categories ? `${categories.length} categorías en el catálogo` : "Consultando categorías"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertTitle>No se pudieron cargar las categorías</AlertTitle>
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          ) : isPending ? (
            <div className="flex gap-2">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-6 w-14" />
              ))}
            </div>
          ) : (
            <ul className="flex flex-wrap gap-2" aria-label="Categorías">
              {categories.map((category) => (
                <li key={category.code}>
                  <Badge variant="outline">{category.code}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
