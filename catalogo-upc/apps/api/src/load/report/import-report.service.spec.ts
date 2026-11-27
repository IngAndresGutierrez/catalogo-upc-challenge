import {
  ImportReportRepository,
  ImportRowRecord,
} from './import-report.repository';
import { ImportReportService } from './import-report.service';

const row = (overrides: Partial<ImportRowRecord>): ImportRowRecord => ({
  lineNumber: 2,
  sourceId: '1',
  rawLine: '1,Leche,778100434956,LAC,LAC-LEC,...',
  status: 'LOADED',
  reasons: [],
  importedAt: new Date('2026-11-27T10:00:00.000Z'),
  product: { id: 7, upcCode: 778100434956n },
  ...overrides,
});

function serviceWith(rows: ImportRowRecord[]) {
  const repository = {
    findAll: jest.fn().mockResolvedValue(rows),
  } as unknown as ImportReportRepository;
  return new ImportReportService(repository);
}

describe('ImportReportService (MEJ-02)', () => {
  it('R-1: resume los estados y la fecha de la última carga', async () => {
    const report = await serviceWith([
      row({ lineNumber: 2 }),
      row({
        lineNumber: 3,
        status: 'NORMALIZED',
        importedAt: new Date('2026-11-27T11:30:00.000Z'),
      }),
      row({ lineNumber: 4, status: 'REJECTED', product: null }),
      row({ lineNumber: 5, status: 'REJECTED', product: null }),
    ]).build();

    expect(report.summary).toEqual({
      totalRows: 4,
      loaded: 1,
      normalized: 1,
      rejected: 2,
      lastLoadedAt: '2026-11-27T11:30:00Z',
    });
  });

  it('R-2: cada fila trae sus datos y el producto con el UPC de 12 dígitos', async () => {
    const report = await serviceWith([
      row({
        lineNumber: 24,
        product: { id: 30, upcCode: 10433218194n },
        reasons: ['Advertencia'],
      }),
      row({
        lineNumber: 39,
        status: 'REJECTED',
        product: null,
        reasons: ['notación científica'],
      }),
    ]).build();

    expect(report.rows).toEqual([
      {
        lineNumber: 24,
        sourceId: '1',
        status: 'LOADED',
        reasons: ['Advertencia'],
        rawLine: '1,Leche,778100434956,LAC,LAC-LEC,...',
        product: { id: 30, upcCode: '010433218194' },
      },
      {
        lineNumber: 39,
        sourceId: '1',
        status: 'REJECTED',
        reasons: ['notación científica'],
        rawLine: '1,Leche,778100434956,LAC,LAC-LEC,...',
        product: null,
      },
    ]);
  });

  it('sin carga previa devuelve un resumen vacío', async () => {
    await expect(serviceWith([]).build()).resolves.toEqual({
      summary: {
        totalRows: 0,
        loaded: 0,
        normalized: 0,
        rejected: 0,
        lastLoadedAt: null,
      },
      rows: [],
    });
  });
});
