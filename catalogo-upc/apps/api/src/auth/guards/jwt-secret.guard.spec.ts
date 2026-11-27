import { UnauthorizedException } from '@nestjs/common';
import { SKIP_JWT_SECRET_KEY } from '../decorators/skip-jwt-secret.decorator';
import { httpContext, reflectorWith } from './guard-test-utils';
import { JwtSecretGuard } from './jwt-secret.guard';

const SECRET = 'goes-challenge-jwt-secret';

describe('JwtSecretGuard (D-08)', () => {
  const guard = new JwtSecretGuard(SECRET, reflectorWith());
  const ctx = (secret?: string) =>
    httpContext({ method: 'GET', headers: { 'x-jwt-secret': secret } });

  it('deja pasar si X-Jwt-Secret coincide con el secreto de la API', () => {
    expect(guard.canActivate(ctx(SECRET))).toBe(true);
  });

  it('401 si falta el header', () => {
    expect(() => guard.canActivate(ctx())).toThrow(
      new UnauthorizedException('Falta el header X-Jwt-Secret'),
    );
  });

  it('401 si el secreto no coincide (no se pueden fabricar tokens con otro secreto)', () => {
    expect(() => guard.canActivate(ctx('otro-secreto'))).toThrow(
      'X-Jwt-Secret inválido',
    );
  });

  it('no exige el header en rutas con @SkipJwtSecret (POST /load, /health)', () => {
    const skipping = new JwtSecretGuard(
      SECRET,
      reflectorWith({ [SKIP_JWT_SECRET_KEY]: true }),
    );
    expect(skipping.canActivate(ctx())).toBe(true);
  });
});
