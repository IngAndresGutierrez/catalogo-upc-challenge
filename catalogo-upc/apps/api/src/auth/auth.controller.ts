import { Controller, Get, Query } from '@nestjs/common';
import { AuthService } from './auth.service';
import { Public } from './decorators/public.decorator';
import { LoginQueryDto } from './dto/login-query.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** HU-03 CA-1/CA-2. Requiere X-Jwt-Secret como el resto de rutas (D-08). */
  @Public()
  @Get('login')
  login(
    @Query() { username, password }: LoginQueryDto,
  ): Promise<{ accessToken: string }> {
    return this.auth.login(username, password);
  }
}
