import { Injectable } from '@nestjs/common';
import { toIsoUtc } from '../../common/dates/iso-utc';
import { formatUpc } from '../../common/upc/upc';
import type { ImportReport } from './import-report';
import { ImportReportRepository } from './import-report.repository';

/** Reporte de la carga inicial a partir del staging (MEJ-02, D-23). */
@Injectable()
export class ImportReportService {
  constructor(private readonly repository: ImportReportRepository) {}

  async build(): Promise<ImportReport> {
    const records = await this.repository.findAll();
    const count = (status: string) =>
      records.filter((r) => r.status === status).length;
    const last = records.reduce<Date | null>(
      (max, r) => (max === null || r.importedAt > max ? r.importedAt : max),
      null,
    );

    return {
      summary: {
        totalRows: records.length,
        loaded: count('LOADED'),
        normalized: count('NORMALIZED'),
        rejected: count('REJECTED'),
        lastLoadedAt: last ? toIsoUtc(last) : null,
      },
      rows: records.map((r) => ({
        lineNumber: r.lineNumber,
        sourceId: r.sourceId,
        status: r.status,
        reasons: r.reasons,
        rawLine: r.rawLine,
        product: r.product
          ? { id: r.product.id, upcCode: formatUpc(r.product.upcCode) }
          : null,
      })),
    };
  }
}
