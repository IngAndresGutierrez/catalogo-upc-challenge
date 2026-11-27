import { z } from "zod";

/** Mismas reglas que la API (PDF §6): la API las vuelve a validar. */
export const productFormSchema = z.object({
  upcCode: z
    .string()
    .trim()
    .min(1, "Ingresa el UpcCode")
    .regex(/^\d{12}$/, "El UpcCode debe tener 12 dígitos"),
  upcDescription: z.string().trim().max(200, "Máximo 200 caracteres"),
  categoryCode: z.string().min(1, "Selecciona una categoría"),
  subcategoryCode: z.string().min(1, "Selecciona una subcategoría"),
  // Auditoría: se muestra y se envía tal como se ve (HU-02 CA-7).
  dateAdded: z.string(),
  updatedDate: z.string(),
  addedBy: z.string(),
  modifiedBy: z.string(),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;
