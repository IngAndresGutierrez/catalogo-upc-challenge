import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface Category {
  code: string;
}

export interface Subcategory {
  code: string;
  categoryCode: string;
}

export const categoryKeys = {
  all: ["categories"] as const,
  subcategories: (categoryCode: string) => ["categories", categoryCode, "subcategories"] as const,
};

export function useCategories() {
  return useQuery({
    queryKey: categoryKeys.all,
    queryFn: () => api.get<Category[]>("/categories"),
  });
}

export function useSubcategories(categoryCode: string | undefined) {
  return useQuery({
    queryKey: categoryKeys.subcategories(categoryCode ?? ""),
    queryFn: () =>
      api.get<Subcategory[]>(`/categories/${encodeURIComponent(categoryCode!)}/subcategories`),
    enabled: Boolean(categoryCode),
  });
}
