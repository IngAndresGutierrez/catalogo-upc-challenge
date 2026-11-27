import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../auth/decorators/public.decorator';
import { SkipJwtSecret } from '../auth/decorators/skip-jwt-secret.decorator';
import { HealthReport } from './health-report';
import { HealthService } from './health.service';

/** HU-E2: lo consulta el healthcheck de Docker, que no tiene credenciales (D-21). */
@Public()
@SkipJwtSecret()
@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  async check(
    @Res({ passthrough: true }) res: Response,
  ): Promise<HealthReport> {
    const report = await this.health.check();
    res.status(
      report.status === 'ok' ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE,
    );
    return report;
  }
}
