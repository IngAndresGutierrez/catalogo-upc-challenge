import { timingSafeEqual } from 'node:crypto';
import {
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SKIP_JWT_SECRET_KEY } from '../decorators/skip-jwt-secret.decorator';

export const JWT_SECRET_HEADER = 'x-jwt-secret';

/**
 * D-08: el Front envía JWT_SECRET en X-Jwt-Secret en todas las peticiones (PDF §7).
 * La API lo compara en tiempo constante con su propio secreto para que nadie pueda
 * firmar tokens con un secreto arbitrario.
 */
export class JwtSecretGuard implements CanActivate {
  private readonly expected: Buffer;

  constructor(
    secret: string,
    private readonly reflector: Reflector,
  ) {
    this.expected = Buffer.from(secret, 'utf8');
  }

  canActivate(context: ExecutionContext): boolean {
    const skip = this.reflector.getAllAndOverride<boolean>(
      SKIP_JWT_SECRET_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (skip) return true;

    const request = context
      .switchToHttp()
      .getRequest<{ headers: Record<string, unknown> }>();
    const received = request.headers[JWT_SECRET_HEADER];
    if (typeof received !== 'string' || received.length === 0) {
      throw new UnauthorizedException('Falta el header X-Jwt-Secret');
    }
    const actual = Buffer.from(received, 'utf8');
    if (
      actual.length !== this.expected.length ||
      !timingSafeEqual(actual, this.expected)
    ) {
      throw new UnauthorizedException('X-Jwt-Secret inválido');
    }
    return true;
  }
}
