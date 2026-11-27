import { Module } from '@nestjs/common';
import { CatalogImportRepository } from './catalog-import.repository';
import { LoadController } from './load.controller';
import { LoadService } from './load.service';

@Module({
  controllers: [LoadController],
  providers: [LoadService, CatalogImportRepository],
  exports: [LoadService],
})
export class LoadModule {}
