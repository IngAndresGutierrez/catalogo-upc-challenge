import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HEALTH_OPTIONS, HealthOptions } from './health-report';
import { HealthService } from './health.service';

/** La versión sale del package.json de la API (misma ruta relativa desde src/ y dist/). */
function apiVersion(): string {
  const manifest = readFileSync(
    path.resolve(__dirname, '../../package.json'),
    'utf8',
  );
  return (JSON.parse(manifest) as { version: string }).version;
}

@Module({
  controllers: [HealthController],
  providers: [
    HealthService,
    {
      provide: HEALTH_OPTIONS,
      useFactory: (): HealthOptions => ({
        timeoutMs: 2_000,
        version: apiVersion(),
      }),
    },
  ],
})
export class HealthModule {}
