import type { Metadata } from "next";
import { EditProductScreen } from "@/features/products/components/edit-product-screen";

export const metadata: Metadata = { title: "Editar producto" };

export default function EditProductPage() {
  return <EditProductScreen />;
}
