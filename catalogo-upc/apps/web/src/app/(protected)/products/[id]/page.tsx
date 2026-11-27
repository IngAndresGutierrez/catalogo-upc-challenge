import type { Metadata } from "next";
import { ProductDetailScreen } from "@/features/products/components/product-detail-screen";

export const metadata: Metadata = { title: "Detalle de producto" };

export default function ProductDetailPage() {
  return <ProductDetailScreen />;
}
