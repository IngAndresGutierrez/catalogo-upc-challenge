import { ValidateBy, ValidationOptions } from 'class-validator';
import { isIsoUtc } from '../dates/iso-utc';

/** Valida fechas UTC ISO 8601 sin milisegundos (YYYY-MM-DDTHH:mm:ssZ). */
export function IsIsoUtc(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isIsoUtc',
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && isIsoUtc(value),
        defaultMessage: (args) =>
          `${args?.property} debe ser una fecha UTC ISO 8601 (ej. 2026-01-15T14:30:00Z)`,
      },
    },
    options,
  );
}
