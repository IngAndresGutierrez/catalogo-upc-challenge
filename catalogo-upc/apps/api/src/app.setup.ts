import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpExceptionFilter } from './common/http/http-exception.filter';
import { validationExceptionFactory } from './common/http/validation-exception.factory';
import { Env } from './config/env';

/** Configuración compartida por main.ts y las pruebas de integración. */
export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService<Env, true>);

  // T-11: el PDF exige aceptar peticiones de cualquier origen.
  app.enableCors({ origin: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationExceptionFactory,
    }),
  );
  app.useGlobalFilters(
    new HttpExceptionFilter(
      config.get('EXPOSE_ERROR_DETAILS', { infer: true }),
    ),
  );
  app.enableShutdownHooks();
}
