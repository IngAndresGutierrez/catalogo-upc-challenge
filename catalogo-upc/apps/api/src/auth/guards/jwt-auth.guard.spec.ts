import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { AuthUser } from '../auth-user';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { FakeRequest, httpContext, reflectorWith } from './guard-test-utils';
import { JwtAuthGuard } from './jwt-auth.guard';

const ADMIN: AuthUser = {
  id: 1,
  username: 'admin@prueba.local',
  role: 'admin',
};

describe('JwtAuthGuard (HU-03 CA-3, D-09)', () => {
  const auth = {
    verify: jest.fn((token: string) =>
      token === 'valid'
        ? Promise.resolve(ADMIN)
        : Promise.reject(new UnauthorizedException('Token inválido')),
    ),
  } as unknown as AuthService;
  const guard = new JwtAuthGuard(auth, reflectorWith());

  it('GET: lee el token de Authorization: Bearer y expone request.user', async () => {
    const req: FakeRequest = {
      method: 'GET',
      headers: { authorization: 'Bearer valid' },
    };
    await expect(guard.canActivate(httpContext(req))).resolves.toBe(true);
    expect(req.user).toEqual(ADMIN);
  });

  it('GET sin token → 401', async () => {
    await expect(
      guard.canActivate(httpContext({ method: 'GET', headers: {} })),
    ).rejects.toThrow('Falta el token en el header Authorization: Bearer');
  });

  it('GET con token en el body no se acepta (estricto)', async () => {
    await expect(
      guard.canActivate(
        httpContext({ method: 'GET', headers: {}, body: { token: 'valid' } }),
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
    '%s: lee el token de body.token y lo quita antes de validar el DTO',
    async (method) => {
      const req: FakeRequest = {
        method,
        headers: {},
        body: { token: 'valid', upcCode: '1' },
      };
      await expect(guard.canActivate(httpContext(req))).resolves.toBe(true);
      expect(req.body).toEqual({ upcCode: '1' });
      expect(req.user).toEqual(ADMIN);
    },
  );

  it('POST con token solo en Bearer → 401 (debe ir en el body)', async () => {
    const req: FakeRequest = {
      method: 'POST',
      headers: { authorization: 'Bearer valid' },
      body: {},
    };
    await expect(guard.canActivate(httpContext(req))).rejects.toThrow(
      'Falta el token en el body (campo token)',
    );
  });

  it('token inválido → 401', async () => {
    const req: FakeRequest = {
      method: 'GET',
      headers: { authorization: 'Bearer basura' },
    };
    await expect(guard.canActivate(httpContext(req))).rejects.toThrow(
      'Token inválido',
    );
  });

  it('rutas @Public no exigen token', async () => {
    const open = new JwtAuthGuard(
      auth,
      reflectorWith({ [IS_PUBLIC_KEY]: true }),
    );
    await expect(
      open.canActivate(httpContext({ method: 'GET', headers: {} })),
    ).resolves.toBe(true);
  });
});
