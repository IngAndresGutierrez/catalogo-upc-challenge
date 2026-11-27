import { Controller, Get } from '@nestjs/common';
import type { ImportReport } from './import-report';
import { ImportReportService } from './import-report.service';

/** GET /load/report: lectura con token para admin y manager (D-23). */
@Controller('load/report')
export class ImportReportController {
  constructor(private readonly report: ImportReportService) {}

  @Get()
  get(): Promise<ImportReport> {
    return this.report.build();
  }
}
