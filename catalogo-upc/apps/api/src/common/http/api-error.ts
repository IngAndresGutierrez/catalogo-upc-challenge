/** Cuerpo de error único de la API (D-11). */
export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string;
  path: string;
  timestamp: string;
  /** Errores de validación por campo (solo en 400). */
  fields?: Record<string, string>;
  /** Detalle técnico de errores inesperados, si EXPOSE_ERROR_DETAILS=true (HU-02 CA-10). */
  detail?: { name: string; message: string; code?: string; stack?: string };
}

/** Payload que acompaña a una BadRequestException de validación. */
export interface ValidationErrorPayload {
  message: string;
  fields: Record<string, string>;
}
