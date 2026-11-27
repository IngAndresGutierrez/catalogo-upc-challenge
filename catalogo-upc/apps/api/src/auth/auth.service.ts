import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PasswordCipher } from '../common/crypto/password-cipher';
import { UsersRepository } from '../users/users.repository';
import { AuthUser, JwtPayload, USER_ROLES } from './auth-user';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly cipher: PasswordCipher,
    private readonly jwt: JwtService,
  ) {}

  /**
   * HU-03 CA-1 y CA-2. Los mensajes distinguen usuario inexistente de contraseña
   * incorrecta porque el PDF lo exige (D-10, T-05).
   */
  async login(
    rawUsername: string,
    password: string,
  ): Promise<{ accessToken: string }> {
    const username = rawUsername.trim().toLowerCase();
    const user = await this.users.findByUsername(username);
    if (!user)
      throw new UnauthorizedException(`El usuario ${username} no existe`);
    if (!this.cipher.matches(password, user.passwordEncrypted)) {
      throw new UnauthorizedException('La contraseña es incorrecta');
    }
    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
      role: user.role,
    };
    return { accessToken: await this.jwt.signAsync(payload) };
  }

  /** Valida firma HS256 y forma del payload; cualquier fallo es 401. */
  async verify(token: string): Promise<AuthUser> {
    let payload: Partial<JwtPayload>;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token, {
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Token inválido');
    }
    const { sub, username, role } = payload;
    if (
      typeof sub !== 'number' ||
      typeof username !== 'string' ||
      !USER_ROLES.includes(role as JwtPayload['role'])
    ) {
      throw new UnauthorizedException('Token inválido');
    }
    return { id: sub, username, role: role as JwtPayload['role'] };
  }
}
