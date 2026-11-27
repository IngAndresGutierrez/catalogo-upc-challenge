import { UserRole } from '../generated/prisma/enums';

export const USER_ROLES = [
  'admin',
  'manager',
] as const satisfies readonly UserRole[];

/** Usuario autenticado, disponible en `request.user` tras el JwtAuthGuard. */
export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
}

/** Payload del JWT: incluye el rol (PDF §7) y no lleva `exp` (el token no expira). */
export interface JwtPayload {
  sub: number;
  username: string;
  role: UserRole;
}
