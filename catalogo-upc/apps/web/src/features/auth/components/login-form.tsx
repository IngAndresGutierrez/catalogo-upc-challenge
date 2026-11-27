"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircleIcon } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/http-client";
import { loginSchema, LoginValues } from "../schemas";

interface LoginFormProps {
  /** Debe rechazar con ApiError si la API no acepta las credenciales. */
  onSubmit: (values: LoginValues) => Promise<void>;
}

/** Formulario de login (presentacional): valida en el cliente y muestra el error de la API. */
export function LoginForm({ onSubmit }: LoginFormProps) {
  const [apiError, setApiError] = useState<string | null>(null);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const submit = form.handleSubmit(async (values) => {
    setApiError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      setApiError(error instanceof ApiError ? error.message : "No se pudo iniciar sesión");
    }
  });

  const { isSubmitting } = form.formState;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      {apiError && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>No pudimos iniciar tu sesión</AlertTitle>
          <AlertDescription>{apiError}</AlertDescription>
        </Alert>
      )}
      <FieldGroup>
        <Controller
          name="username"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="username">Usuario</FieldLabel>
              <Input
                {...field}
                id="username"
                type="email"
                autoComplete="username"
                placeholder="admin@prueba.local"
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="password">Contraseña</FieldLabel>
              <Input
                {...field}
                id="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
      </FieldGroup>
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting && <Spinner data-icon="inline-start" aria-label="Validando" />}
        Iniciar sesión
      </Button>
    </form>
  );
}
