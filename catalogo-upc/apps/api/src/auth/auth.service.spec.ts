import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PasswordCipher } from '../common/crypto/password-cipher';
import { UsersRepository } from '../users/users.repository';
import { AuthService } from './auth.service';

const KEY = '6f1d2c3b4a5968778695a4b3c2d1e0f00f1e2d3c4b5a69788796a5b4c3d2e1f0';
const SECRET = 'test-secret-de-al-menos-16';

describe('AuthService', () => {
  const cipher = new PasswordCipher(KEY);
  const jwt = new JwtService({
    secret: SECRET,
    signOptions: { algorithm: 'HS256' },
  });
  const users = {
    findByUsername: jest.fn((username: string) =>
      Promise.resolve(
        username === 'admin@prueba.local'
          ? {
              id: 1,
              username,
              role: 'admin' as const,
              passwordEncrypted: cipher.encrypt('Admin123!'),
            }
          : null,
      ),
    ),
  } as unknown as UsersRepository;
  const service = new AuthService(users, cipher, jwt);

  const decodeSegment = (token: string, i: number) =>
    JSON.parse(
      Buffer.from(token.split('.')[i], 'base64url').toString(),
    ) as Record<string, unknown>;

  describe('login', () => {
    it('HU-03 CA-1: credenciales válidas → accessToken HS256 con el rol y sin expiración', async () => {
      const { accessToken } = await service.login(
        'admin@prueba.local',
        'Admin123!',
      );

      expect(decodeSegment(accessToken, 0)).toMatchObject({
        alg: 'HS256',
        typ: 'JWT',
      });
      const payload = decodeSegment(accessToken, 1);
      expect(payload).toMatchObject({
        sub: 1,
        username: 'admin@prueba.local',
        role: 'admin',
      });
      expect(payload).not.toHaveProperty('exp');
      expect(() => jwt.verify(accessToken, { secret: SECRET })).not.toThrow();
    });

    it('el usuario no distingue mayúsculas ni espacios (D-10)', async () => {
      await expect(
        service.login('  ADMIN@prueba.local ', 'Admin123!'),
      ).resolves.toHaveProperty('accessToken');
    });

    it('HU-03 CA-2: usuario inexistente → 401 indicando que no existe', async () => {
      const attempt = service.login('nadie@prueba.local', 'x');
      await expect(attempt).rejects.toThrow(UnauthorizedException);
      await expect(attempt).rejects.toThrow(
        'El usuario nadie@prueba.local no existe',
      );
    });

    it('HU-03 CA-2: contraseña incorrecta → 401 indicando que la contraseña es incorrecta', async () => {
      const attempt = service.login('admin@prueba.local', 'mala');
      await expect(attempt).rejects.toThrow(UnauthorizedException);
      await expect(attempt).rejects.toThrow('La contraseña es incorrecta');
    });
  });

  describe('verify', () => {
    it('devuelve el usuario autenticado de un token válido', async () => {
      const { accessToken } = await service.login(
        'admin@prueba.local',
        'Admin123!',
      );
      await expect(service.verify(accessToken)).resolves.toEqual({
        id: 1,
        username: 'admin@prueba.local',
        role: 'admin',
      });
    });

    it('rechaza un token firmado con otro secreto', async () => {
      const forged = new JwtService({ secret: 'otro-secreto-cualquiera' }).sign(
        {
          sub: 1,
          username: 'x',
          role: 'admin',
        },
      );
      await expect(service.verify(forged)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('rechaza un token con alg none', async () => {
      const header = Buffer.from(
        JSON.stringify({ alg: 'none', typ: 'JWT' }),
      ).toString('base64url');
      const body = Buffer.from(
        JSON.stringify({ sub: 1, username: 'x', role: 'admin' }),
      ).toString('base64url');
      await expect(service.verify(`${header}.${body}.`)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('rechaza un token con un rol desconocido', async () => {
      const token = jwt.sign({ sub: 1, username: 'x', role: 'root' });
      await expect(service.verify(token)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('rechaza basura', async () => {
      await expect(service.verify('no-es-un-jwt')).rejects.toThrow(
        'Token inválido',
      );
    });
  });
});
