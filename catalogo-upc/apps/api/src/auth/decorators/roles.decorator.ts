import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../generated/prisma/enums';

export const ROLES_KEY = 'auth:roles';

/** Restringe la acción a los roles indicados (HU-03 CA-5, HU-04). */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
