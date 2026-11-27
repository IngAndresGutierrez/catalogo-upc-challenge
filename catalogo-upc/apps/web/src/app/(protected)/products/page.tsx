import type { Metadata } from "next";
import { CatalogOverview } from "@/features/categories/components/catalog-overview";

export const metadata: Metadata = { title: "Productos" };

export default function ProductsPage() {
  return <CatalogOverview />;
}
