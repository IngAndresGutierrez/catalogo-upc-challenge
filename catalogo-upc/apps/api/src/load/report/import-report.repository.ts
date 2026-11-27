import { Injectable } from '@nestjs/common';
import { ImportRowStatus } from '../../generated/prisma/enums';
import { PrismaService } from '../../prisma/prisma.service';

export interface ImportRowRecord {
  lineNumber: number;
  sourceId: string | null;
  rawLine: string;
  status: ImportRowStatus;
  reasons: string[];
  importedAt: Date;
  product: { id: number; upcCode: bigint } | null;
}

@Injectable()
export class ImportReportRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Todas las filas del staging (D-01), en el orden del archivo. */
  findAll(): Promise<ImportRowRecord[]> {
    return this.prisma.productImportRow.findMany({
      orderBy: { lineNumber: 'asc' },
      select: {
        lineNumber: true,
        sourceId: true,
        rawLine: true,
        status: true,
        reasons: true,
        importedAt: true,
        product: { select: { id: true, upcCode: true } },
      },
    });
  }
}
