import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { LoadService } from '../load/load.service';

/** `npm run db:load`: ejecuta la carga inicial desde la línea de comandos e imprime el resumen. */
async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  try {
    const summary = await app.get(LoadService).run();
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
