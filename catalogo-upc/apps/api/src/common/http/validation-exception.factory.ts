import { BadRequestException } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { ValidationErrorPayload } from './api-error';

/** Convierte los errores de class-validator en un 400 con un mensaje legible y `fields` por campo. */
export function validationExceptionFactory(
  errors: ValidationError[],
): BadRequestException {
  const fields: Record<string, string> = {};
  for (const error of flatten(errors)) {
    const constraints = error.constraints ?? {};
    // Si el campo falta, "es obligatorio" es más útil que el error de formato.
    const message =
      constraints.isDefined ??
      constraints.isNotEmpty ??
      Object.values(constraints)[0];
    if (message) fields[error.property] = message;
  }
  const payload: ValidationErrorPayload = {
    message: Object.values(fields).join('. '),
    fields,
  };
  return new BadRequestException(payload);
}

function flatten(errors: ValidationError[]): ValidationError[] {
  return errors.flatMap((e) => [e, ...flatten(e.children ?? [])]);
}
