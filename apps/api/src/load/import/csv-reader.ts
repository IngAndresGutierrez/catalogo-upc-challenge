import { parse } from 'csv-parse/sync';

export const CSV_HEADER = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
] as const;

export interface RawCsvRow {
  /** Línea del archivo (1 = encabezado). */
  lineNumber: number;
  /** Texto original de la fila, tal como viene en el archivo. */
  rawLine: string;
  fields: string[];
}

interface ParsedRecord {
  record: string[];
  raw: string;
  info: { lines: number };
}

/**
 * Lee el CSV con un parser real (comillas, BOM) sin descartar filas mal formadas:
 * las filas con columnas de más o de menos se resuelven en el plan de importación.
 */
export function readCsvRows(content: string): RawCsvRow[] {
  const records = parse(content, {
    bom: true,
    relax_column_count: true,
    skip_empty_lines: true,
    raw: true,
    info: true,
  }) as unknown as ParsedRecord[];

  const [header, ...rows] = records;
  const headerOk =
    header?.record.length === CSV_HEADER.length &&
    CSV_HEADER.every((name, i) => header.record[i]?.trim() === name);
  if (!headerOk) {
    throw new Error(
      `Encabezado inesperado en el CSV. Se esperaba: ${CSV_HEADER.join(',')}`,
    );
  }

  return rows.map(({ record, raw, info }) => ({
    lineNumber: info.lines,
    rawLine: raw.replace(/\r?\n$/, ''),
    fields: record,
  }));
}
