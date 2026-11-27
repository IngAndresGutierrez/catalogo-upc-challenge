import type { Metadata } from "next";
import { ProductsScreen } from "@/features/products/components/products-screen";

export const metadata: Metadata = { title: "Productos" };

export default function ProductsPage() {
  return <ProductsScreen />;
}
