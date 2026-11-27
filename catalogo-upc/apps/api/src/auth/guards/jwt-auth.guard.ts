import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from '../auth.service';
import { AuthUser } from '../auth-user';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

interface AuthenticatedRequest {
  method: string;
  headers: Record<string, unknown>;
  body?: Record<string, unknown>;
  user?: AuthUser;
}

/**
 * HU-03 CA-3 y D-09: en lecturas el token va en `Authorization: Bearer`; en escrituras,
 * en `body.token` (PDF §7). El campo se quita del body para que los DTO no lo vean.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    request.user = await this.auth.verify(this.extractToken(request));
    return true;
  }

  private extractToken(request: AuthenticatedRequest): string {
    if (READ_METHODS.has(request.method.toUpperCase())) {
      const header = request.headers.authorization;
      const [scheme, token] =
        typeof header === 'string' ? header.split(' ') : [];
      if (scheme !== 'Bearer' || !token) {
        throw new UnauthorizedException(
          'Falta el token en el header Authorization: Bearer',
        );
      }
      return token;
    }

    const body = request.body ?? {};
    const { token } = body;
    if (typeof token !== 'string' || token.length === 0) {
      throw new UnauthorizedException(
        'Falta el token en el body (campo token)',
      );
    }
    delete body.token;
    return token;
  }
}
