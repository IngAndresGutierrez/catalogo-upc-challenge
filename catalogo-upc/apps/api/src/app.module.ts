import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { CryptoModule } from './common/crypto/crypto.module';
import { ENV_FILE_PATHS, validateEnv } from './config/env';
import { HealthModule } from './health/health.module';
import { LoadModule } from './load/load.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ENV_FILE_PATHS,
      validate: validateEnv,
    }),
    PrismaModule,
    CryptoModule,
    AuthModule,
    CategoriesModule,
    HealthModule,
    LoadModule,
    ProductsModule,
  ],
})
export class AppModule {}
