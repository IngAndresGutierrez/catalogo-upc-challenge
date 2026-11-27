import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { toIsoUtc } from '../dates/iso-utc';
import { ApiErrorBody } from './api-error';

interface HttpResponseLike {
  status(code: number): { json(body: unknown): void };
}

/**
 * Formato único de errores (D-11). Los errores inesperados responden 500 y, si
 * EXPOSE_ERROR_DETAILS=true, incluyen el detalle técnico para soporte (HU-02 CA-10, T-06).
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  constructor(private readonly exposeDetails: boolean) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<HttpResponseLike>();
    const { url } = http.getRequest<{ url: string }>();
    // Solo la ruta: la query de /auth/login lleva credenciales (T-04).
    const path = url.split('?')[0];

    const body =
      exception instanceof HttpException
        ? this.fromHttpException(exception, path)
        : this.fromUnexpected(exception, path);
    response.status(body.statusCode).json(body);
  }

  private fromHttpException(
    exception: HttpException,
    path: string,
  ): ApiErrorBody {
    const statusCode = exception.getStatus();
    const res = exception.getResponse();
    const payload =
      typeof res === 'object' && res !== null
        ? (res as Record<string, unknown>)
        : {};
    const message =
      typeof payload.message === 'string'
        ? payload.message
        : Array.isArray(payload.message)
          ? payload.message.join('. ')
          : exception.message;
    const body: ApiErrorBody = {
      statusCode,
      error: reasonPhrase(statusCode),
      message,
      path,
      timestamp: toIsoUtc(new Date()),
    };
    if (payload.fields && typeof payload.fields === 'object') {
      body.fields = payload.fields as Record<string, string>;
    }
    return body;
  }

  private fromUnexpected(exception: unknown, path: string): ApiErrorBody {
    const error =
      exception instanceof Error ? exception : new Error(String(exception));
    this.logger.error(error.message, error.stack);
    const code = (error as { code?: unknown }).code;
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: reasonPhrase(HttpStatus.INTERNAL_SERVER_ERROR),
      message: this.exposeDetails
        ? error.message
        : 'Error interno del servidor',
      path,
      timestamp: toIsoUtc(new Date()),
      ...(this.exposeDetails && {
        detail: {
          name: error.name,
          ...(typeof code === 'string' && { code }),
          message: error.message,
          stack: error.stack,
        },
      }),
    };
  }
}

function reasonPhrase(status: number): string {
  const phrases: Record<number, string> = {
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    409: 'Conflict',
    500: 'Internal Server Error',
  };
  return phrases[status] ?? 'Error';
}
