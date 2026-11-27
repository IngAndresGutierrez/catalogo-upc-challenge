import { Module } from '@nestjs/common';
import { CatalogImportRepository } from './catalog-import.repository';
import { LoadController } from './load.controller';
import { LoadService } from './load.service';
import { ImportReportController } from './report/import-report.controller';
import { ImportReportRepository } from './report/import-report.repository';
import { ImportReportService } from './report/import-report.service';

@Module({
  controllers: [LoadController, ImportReportController],
  providers: [
    LoadService,
    CatalogImportRepository,
    ImportReportService,
    ImportReportRepository,
  ],
  exports: [LoadService],
})
export class LoadModule {}
