import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CryptoModule } from './common/crypto/crypto.module';
import { ENV_FILE_PATHS, validateEnv } from './config/env';
import { LoadModule } from './load/load.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ENV_FILE_PATHS,
      validate: validateEnv,
    }),
    PrismaModule,
    CryptoModule,
    LoadModule,
  ],
})
export class AppModule {}
