import type { Metadata } from "next";
import { CreateProductScreen } from "@/features/products/components/create-product-screen";

export const metadata: Metadata = { title: "Nuevo producto" };

export default function NewProductPage() {
  return <CreateProductScreen />;
}
