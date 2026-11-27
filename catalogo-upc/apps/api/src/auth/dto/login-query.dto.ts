import { IsNotEmpty, IsString } from 'class-validator';

/** GET /auth/login?username=&password= (el PDF exige credenciales en la URL, T-04). */
export class LoginQueryDto {
  @IsString({ message: 'username debe ser texto' })
  @IsNotEmpty({ message: 'username es obligatorio' })
  username!: string;

  @IsString({ message: 'password debe ser texto' })
  @IsNotEmpty({ message: 'password es obligatorio' })
  password!: string;
}
