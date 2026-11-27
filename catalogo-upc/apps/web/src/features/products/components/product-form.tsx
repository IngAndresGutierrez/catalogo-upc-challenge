"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircleIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useCategories, useSubcategories } from "@/features/categories/api";
import { ApiError } from "@/lib/http-client";
import { productFormSchema, type ProductFormValues } from "../schemas";

interface ProductFormProps {
  defaultValues: ProductFormValues;
  submitLabel: string;
  /** Debe rechazar con ApiError si la API no acepta el producto. */
  onSubmit: (values: ProductFormValues) => Promise<void>;
  /** HU-02 CA-5: revisa el listado completo antes de enviar. */
  isUpcTaken: (upcCode: string) => Promise<boolean>;
  cancelHref?: string;
}

const AUDIT_FIELDS = [
  { name: "dateAdded", label: "Fecha de alta" },
  { name: "addedBy", label: "Agregado por" },
  { name: "updatedDate", label: "Fecha de modificación" },
  { name: "modifiedBy", label: "Modificado por" },
] as const;

/** Formulario de producto compartido por crear y editar (las variantes son los contenedores). */
export function ProductForm({
  defaultValues,
  submitLabel,
  onSubmit,
  isUpcTaken,
  cancelHref = "/products",
}: ProductFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues,
  });
  const categoryCode = useWatch({ control: form.control, name: "categoryCode" });
  const categories = useCategories();
  const subcategories = useSubcategories(categoryCode || undefined);

  const submit = form.handleSubmit(async (values) => {
    setFormError(null);
    if (await isUpcTaken(values.upcCode)) {
      form.setError("upcCode", {
        message: `El UpcCode ${values.upcCode} ya existe en el catálogo`,
      });
      return;
    }
    try {
      await onSubmit(values);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      const fieldErrors = Object.entries(error.fields).filter(([field]) => field in values);
      for (const [field, message] of fieldErrors) {
        form.setError(field as keyof ProductFormValues, { message });
      }
      if (fieldErrors.length === 0) setFormError(error.message);
    }
  });

  const { isSubmitting } = form.formState;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-8">
      {formError && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>No se pudo guardar el producto</AlertTitle>
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <FieldSet>
        <FieldLegend>Producto</FieldLegend>
        <FieldGroup>
          <Controller
            name="upcCode"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="upcCode">UpcCode</FieldLabel>
                <Input
                  {...field}
                  id="upcCode"
                  inputMode="numeric"
                  maxLength={12}
                  autoComplete="off"
                  placeholder="12 dígitos"
                  className="font-mono"
                  aria-invalid={fieldState.invalid}
                />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <Controller
            name="upcDescription"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="upcDescription">Descripción</FieldLabel>
                <Input {...field} id="upcDescription" aria-invalid={fieldState.invalid} />
                <FieldError errors={[fieldState.error]} />
              </Field>
            )}
          />
          <div className="grid gap-6 sm:grid-cols-2">
            <Controller
              name="categoryCode"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="categoryCode">Categoría</FieldLabel>
                  <Select
                    name={field.name}
                    value={field.value}
                    onValueChange={(value) => {
                      field.onChange(value);
                      // HU-E3: al cambiar la categoría se limpia la subcategoría elegida.
                      form.setValue("subcategoryCode", "", { shouldValidate: false });
                    }}
                    disabled={categories.isPending}
                  >
                    <SelectTrigger id="categoryCode" aria-invalid={fieldState.invalid} onBlur={field.onBlur}>
                      <SelectValue placeholder="Elige una categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {categories.data?.map((c) => (
                          <SelectItem key={c.code} value={c.code}>
                            {c.code}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              name="subcategoryCode"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="subcategoryCode">Subcategoría</FieldLabel>
                  <Select
                    // El key reinicia el Select al cambiar de categoría para que no muestre un valor ajeno.
                    key={categoryCode}
                    name={field.name}
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={!categoryCode || subcategories.isPending}
                  >
                    <SelectTrigger id="subcategoryCode" aria-invalid={fieldState.invalid} onBlur={field.onBlur}>
                      <SelectValue
                        placeholder={categoryCode ? "Elige una subcategoría" : "Primero elige la categoría"}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {subcategories.data?.map((s) => (
                          <SelectItem key={s.code} value={s.code}>
                            {s.code}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </div>
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Auditoría</FieldLegend>
        <FieldDescription>Se registra tal como se muestra aquí.</FieldDescription>
        <div className="grid gap-6 sm:grid-cols-2">
          {AUDIT_FIELDS.map(({ name, label }) => (
            <Controller
              key={name}
              name={name}
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={name}>{label}</FieldLabel>
                  <Input
                    {...field}
                    id={name}
                    readOnly
                    className="bg-muted font-mono"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          ))}
        </div>
      </FieldSet>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" asChild>
          <Link href={cancelHref}>Cancelar</Link>
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Spinner data-icon="inline-start" aria-label="Guardando" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
