import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { api } from "@/lib/api";
import type { ProductFormValues } from "./schemas";
import type { Product } from "./types";
import { findUpcOwner } from "./upc-availability";

export const productKeys = {
  all: ["products"] as const,
  detail: (id: number) => ["products", id] as const,
};

const fetchProducts = () => api.get<Product[]>("/products");

export function useProducts() {
  return useQuery({ queryKey: productKeys.all, queryFn: fetchProducts });
}

export function useProduct(id: number) {
  return useQuery({
    queryKey: productKeys.detail(id),
    queryFn: () => api.get<Product>(`/products/${id}`),
  });
}

/** HU-02 CA-5: descarga el listado completo (sin caché) y revisa si el UPC ya existe. */
export function useUpcAvailability(exceptId?: number) {
  const queryClient = useQueryClient();
  return useCallback(
    async (upcCode: string) => {
      const products = await queryClient.fetchQuery({
        queryKey: productKeys.all,
        queryFn: fetchProducts,
        staleTime: 0,
      });
      return Boolean(findUpcOwner(products, upcCode, exceptId));
    },
    [queryClient, exceptId],
  );
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: ProductFormValues) => api.post<Product>("/products", { body: values }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: productKeys.all }),
  });
}

export function useUpdateProduct(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: ProductFormValues) =>
      api.put<Product>(`/products/${id}`, { body: values }),
    onSuccess: (product) => {
      queryClient.setQueryData(productKeys.detail(id), product);
      return queryClient.invalidateQueries({ queryKey: productKeys.all, exact: true });
    },
  });
}

/** Elimina con DELETE y el token en el body; nunca con el GET del PDF desde un enlace (D-14). */
export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/products/${id}`),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: productKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: productKeys.all, exact: true });
    },
  });
}
