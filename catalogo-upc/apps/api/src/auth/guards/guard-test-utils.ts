import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export interface FakeRequest {
  method: string;
  headers: Record<string, string | undefined>;
  body?: Record<string, unknown>;
  user?: unknown;
}

/** Contexto HTTP mínimo para probar guards sin levantar la app. */
export function httpContext(request: FakeRequest): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => function handler() {},
    getClass: () => class Controller {},
  } as unknown as ExecutionContext;
}

/** Reflector que devuelve los metadatos indicados por clave. */
export function reflectorWith(
  metadata: Record<string, unknown> = {},
): Reflector {
  return {
    getAllAndOverride: (key: string) => metadata[key],
  } as unknown as Reflector;
}
