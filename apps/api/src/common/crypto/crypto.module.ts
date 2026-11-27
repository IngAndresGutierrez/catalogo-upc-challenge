import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Env } from '../../config/env';
import { PasswordCipher } from './password-cipher';

@Global()
@Module({
  providers: [
    {
      provide: PasswordCipher,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new PasswordCipher(
          config.get('PASSWORD_ENCRYPTION_KEY', { infer: true }),
        ),
    },
  ],
  exports: [PasswordCipher],
})
export class CryptoModule {}
