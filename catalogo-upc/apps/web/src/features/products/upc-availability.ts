import type { Product } from "./types";

/** HU-02 CA-5: el Front revisa el listado completo antes de enviar. */
export function findUpcOwner<T extends Pick<Product, "id" | "upcCode">>(
  products: T[],
  upcCode: string,
  exceptId?: number,
): T | undefined {
  return products.find((p) => p.upcCode === upcCode && p.id !== exceptId);
}
