import { ForbiddenException } from '@nestjs/common';
import { AuthUser } from '../auth-user';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { httpContext, reflectorWith } from './guard-test-utils';
import { RolesGuard } from './roles.guard';

const manager: AuthUser = {
  id: 2,
  username: 'manager@prueba.local',
  role: 'manager',
};
const admin: AuthUser = {
  id: 1,
  username: 'admin@prueba.local',
  role: 'admin',
};
const ctx = (user?: AuthUser) =>
  httpContext({ method: 'POST', headers: {}, user });

describe('RolesGuard (HU-03 CA-5)', () => {
  const adminOnly = new RolesGuard(reflectorWith({ [ROLES_KEY]: ['admin'] }));

  it('admin puede ejecutar acciones @Roles("admin")', () => {
    expect(adminOnly.canActivate(ctx(admin))).toBe(true);
  });

  it('manager en una acción @Roles("admin") → 403', () => {
    expect(() => adminOnly.canActivate(ctx(manager))).toThrow(
      ForbiddenException,
    );
    expect(() => adminOnly.canActivate(ctx(manager))).toThrow(
      'El rol manager no tiene permiso para esta acción',
    );
  });

  it('sin @Roles cualquier usuario autenticado pasa (lecturas)', () => {
    expect(new RolesGuard(reflectorWith()).canActivate(ctx(manager))).toBe(
      true,
    );
  });
});
