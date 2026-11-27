import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Configuración compartida por main.ts y las pruebas de integración. */
export function configureApp(app: INestApplication): void {
  // T-11: el PDF exige aceptar peticiones de cualquier origen.
  app.enableCors({ origin: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableShutdownHooks();
}
