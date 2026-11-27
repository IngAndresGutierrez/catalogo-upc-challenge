import { Inject, Injectable } from '@nestjs/common';
import { toIsoUtc } from '../common/dates/iso-utc';
import { PrismaService } from '../prisma/prisma.service';
import { HEALTH_OPTIONS } from './health-report';
import type { HealthOptions, HealthReport } from './health-report';

/** Estado de la API y de la conexión a la BD (HU-E2). */
@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(HEALTH_OPTIONS) private readonly options: HealthOptions,
  ) {}

  async check(): Promise<HealthReport> {
    const database = await this.checkDatabase();
    return {
      status: database.status === 'up' ? 'ok' : 'error',
      timestamp: toIsoUtc(new Date()),
      api: {
        status: 'up',
        uptimeSeconds: Math.floor(process.uptime()),
        version: this.options.version,
      },
      database,
    };
  }

  private async checkDatabase(): Promise<HealthReport['database']> {
    const started = performance.now();
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () =>
          reject(
            new Error(
              `La base de datos no respondió en ${this.options.timeoutMs} ms`,
            ),
          ),
        this.options.timeoutMs,
      );
    });
    try {
      await Promise.race([this.prisma.$queryRaw`SELECT 1`, timeout]);
      return {
        status: 'up',
        latencyMs: Math.round(performance.now() - started),
      };
    } catch (error) {
      return {
        status: 'down',
        error: lastLine(error instanceof Error ? error.message : String(error)),
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

/** Prisma antepone líneas de contexto; la causa útil para un operador es la última. */
function lastLine(message: string): string {
  return (
    message
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .at(-1) ?? message
  );
}
