import { CSV_HEADER, RawCsvRow } from './csv-reader';
import { hasValidUpcCheckDigit, isUpcFormat } from '../../common/upc/upc';

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const DMY_HM = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/;

/** Fila que superó las validaciones individuales; la categoría puede faltar (se infiere luego). */
export interface RowCandidate {
  sourceId: string | null;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string | null;
  subcategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

export interface NormalizedRow {
  candidate: RowCandidate | null;
  /** Correcciones aplicadas (convierten la fila en NORMALIZED). */
  normalizations: string[];
  /** Avisos que no cambian el estado. */
  warnings: string[];
  /** Motivos de rechazo. */
  errors: string[];
}

type Fields = Record<(typeof CSV_HEADER)[number], string>;

/** Validación y normalización de una sola fila (D-01). Las reglas entre filas están en import-plan. */
export function normalizeRow(row: RawCsvRow): NormalizedRow {
  const result: NormalizedRow = {
    candidate: null,
    normalizations: [],
    warnings: [],
    errors: [],
  };

  const fields = toFields(row.fields, result);
  if (!fields) return result;

  const trimmed = Object.fromEntries(
    Object.entries(fields).map(([k, v]) => [k, v.trim()]),
  ) as Fields;
  if (
    ['UpcCode', 'CategoryCode', 'SubCategoryCode'].some(
      (k) => trimmed[k as keyof Fields] !== fields[k as keyof Fields],
    )
  ) {
    result.normalizations.push(
      'Se eliminaron espacios alrededor de los códigos',
    );
  }

  const upcCode = normalizeUpc(trimmed.UpcCode, result);
  const categoryCode = normalizeCode(
    trimmed.CategoryCode,
    'CategoryCode',
    result,
  );
  const subcategoryCode = normalizeCode(
    trimmed.SubCategoryCode,
    'SubCategoryCode',
    result,
  );
  if (!subcategoryCode)
    result.errors.push('SubCategoryCode es obligatorio y viene vacío');
  const dateAdded = normalizeDate(trimmed.DateAdded, 'DateAdded', result);
  const updatedDate = normalizeDate(trimmed.UpdatedDate, 'UpdatedDate', result);
  if (!trimmed.AddedBy) result.errors.push('AddedBy viene vacío');
  if (!trimmed.ModifiedBy) result.errors.push('ModifiedBy viene vacío');

  const upcDescription = trimmed.UpcDescription || null;
  if (!upcDescription)
    result.warnings.push(
      'Advertencia: UpcDescription vacía (no es obligatoria)',
    );

  if (
    result.errors.length > 0 ||
    !upcCode ||
    !subcategoryCode ||
    !dateAdded ||
    !updatedDate
  ) {
    return result;
  }

  result.candidate = {
    sourceId: trimmed.Id || null,
    upcCode,
    upcDescription,
    categoryCode,
    subcategoryCode,
    dateAdded,
    updatedDate,
    addedBy: trimmed.AddedBy,
    modifiedBy: trimmed.ModifiedBy,
  };
  return result;
}

function toFields(values: string[], result: NormalizedRow): Fields | null {
  let cells = values;
  if (cells.length === CSV_HEADER.length + 1) {
    // Coma sin comillas en la descripción: "Cereal 500g, Pack 2" partida en dos columnas.
    const merged = [cells[0], `${cells[1]},${cells[2]}`, ...cells.slice(3)];
    if (isUpcFormat(merged[2].trim())) {
      cells = merged;
      result.normalizations.push(
        'Se unió la descripción partida por una coma sin comillas',
      );
    }
  }
  if (cells.length !== CSV_HEADER.length) {
    result.errors.push(
      `La fila tiene ${values.length} columnas y se esperaban ${CSV_HEADER.length}`,
    );
    return null;
  }
  return Object.fromEntries(
    CSV_HEADER.map((name, i) => [name, cells[i]]),
  ) as Fields;
}

function normalizeUpc(value: string, result: NormalizedRow): string | null {
  if (isUpcFormat(value)) return value;
  if (!value) {
    result.errors.push('UpcCode es obligatorio y viene vacío');
    return null;
  }
  if (/e[+-]?\d+$/i.test(value)) {
    result.errors.push(
      `UpcCode "${value}" está en notación científica: se perdieron dígitos y no se puede recuperar`,
    );
    return null;
  }
  const withZeros = value.replace(/[oO]/g, '0');
  if (withZeros !== value && hasValidUpcCheckDigit(withZeros)) {
    result.normalizations.push(
      `UpcCode "${value}" corregido a "${withZeros}" (letra O por cero, dígito verificador válido)`,
    );
    return withZeros;
  }
  const padded = value.padStart(12, '0');
  if (/^\d{11}$/.test(value) && hasValidUpcCheckDigit(padded)) {
    result.normalizations.push(
      `UpcCode "${value}" completado a "${padded}" (cero inicial perdido, dígito verificador válido)`,
    );
    return padded;
  }
  result.errors.push(`UpcCode "${value}" inválido: debe tener 12 dígitos`);
  return null;
}

function normalizeCode(
  value: string,
  field: string,
  result: NormalizedRow,
): string | null {
  if (!value) return null;
  const upper = value.toUpperCase();
  if (upper !== value)
    result.normalizations.push(`${field} "${value}" convertido a mayúsculas`);
  return upper;
}

function normalizeDate(
  value: string,
  field: string,
  result: NormalizedRow,
): Date | null {
  if (ISO_UTC.test(value)) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }
  const match = DMY_HM.exec(value);
  if (match) {
    const [, dd, mm, yyyy, hh, min] = match;
    const iso = `${yyyy}-${mm}-${dd}T${hh}:${min}:00Z`;
    const date = new Date(iso);
    if (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().startsWith(`${yyyy}-${mm}-${dd}`)
    ) {
      result.normalizations.push(
        `${field} "${value}" interpretada como ${iso} (UTC)`,
      );
      return date;
    }
  }
  result.errors.push(`${field} "${value}" no es una fecha UTC ISO 8601 válida`);
  return null;
}
