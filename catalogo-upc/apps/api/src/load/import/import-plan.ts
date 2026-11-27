import { RawCsvRow } from './csv-reader';
import { normalizeRow, RowCandidate } from './row-normalizer';
import { toUpcBigInt } from '../../common/upc/upc';

export type ImportRowStatus = 'LOADED' | 'NORMALIZED' | 'REJECTED';

export interface PlannedRow {
  lineNumber: number;
  sourceId: string | null;
  rawLine: string;
  status: ImportRowStatus;
  reasons: string[];
  /** UPC del producto al que quedó vinculada la fila (solo si no fue rechazada). */
  upcCode: bigint | null;
}

export interface PlannedProduct {
  upcCode: bigint;
  upcDescription: string | null;
  categoryCode: string;
  subcategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

export interface ImportPlan {
  categories: string[];
  subcategories: { code: string; categoryCode: string }[];
  products: PlannedProduct[];
  rows: PlannedRow[];
}

interface WorkingRow {
  raw: RawCsvRow;
  candidate: RowCandidate | null;
  normalizations: string[];
  warnings: string[];
  errors: string[];
}

/**
 * Construye el plan de importación (D-01): todas las filas quedan registradas con
 * estado y motivos; solo las válidas o normalizables pasan al catálogo.
 */
export function buildImportPlan(rawRows: RawCsvRow[]): ImportPlan {
  const work: WorkingRow[] = rawRows.map((raw) => ({
    raw,
    ...normalizeRow(raw),
  }));

  const ownership = resolveSubcategoryOwnership(work);
  applyCategoryRules(work, ownership);
  rejectDuplicateUpcs(work);

  const accepted = work.filter((w) => w.candidate && w.errors.length === 0);
  const products: PlannedProduct[] = accepted.map(({ candidate: c }) => ({
    upcCode: toUpcBigInt(c!.upcCode),
    upcDescription: c!.upcDescription,
    categoryCode: c!.categoryCode!,
    subcategoryCode: c!.subcategoryCode,
    dateAdded: c!.dateAdded,
    updatedDate: c!.updatedDate,
    addedBy: c!.addedBy,
    modifiedBy: c!.modifiedBy,
  }));

  const subcategories = [
    ...new Map(products.map((p) => [p.subcategoryCode, p.categoryCode])),
  ]
    .map(([code, categoryCode]) => ({ code, categoryCode }))
    .sort((a, b) => a.code.localeCompare(b.code));
  const categories = [...new Set(products.map((p) => p.categoryCode))].sort();

  const rows: PlannedRow[] = work.map((w) => {
    const rejected = !w.candidate || w.errors.length > 0;
    return {
      lineNumber: w.raw.lineNumber,
      sourceId: w.raw.fields[0]?.trim() || null,
      rawLine: w.raw.rawLine,
      status: rejected
        ? 'REJECTED'
        : w.normalizations.length > 0
          ? 'NORMALIZED'
          : 'LOADED',
      reasons: [...w.errors, ...w.normalizations, ...w.warnings],
      upcCode: rejected ? null : toUpcBigInt(w.candidate!.upcCode),
    };
  });

  return { categories, subcategories, products, rows };
}

/** Cada subcategoría pertenece a la categoría que más filas le asignan (empate: la primera). */
function resolveSubcategoryOwnership(work: WorkingRow[]): Map<string, string> {
  const votes = new Map<string, Map<string, number>>();
  for (const { candidate } of work) {
    if (!candidate?.categoryCode) continue;
    const byCategory =
      votes.get(candidate.subcategoryCode) ?? new Map<string, number>();
    byCategory.set(
      candidate.categoryCode,
      (byCategory.get(candidate.categoryCode) ?? 0) + 1,
    );
    votes.set(candidate.subcategoryCode, byCategory);
  }
  const ownership = new Map<string, string>();
  for (const [sub, byCategory] of votes) {
    const [winner] = [...byCategory].reduce((best, entry) =>
      entry[1] > best[1] ? entry : best,
    );
    ownership.set(sub, winner);
  }
  return ownership;
}

/** Regla de negocio 3: la subcategoría debe pertenecer a la categoría indicada. */
function applyCategoryRules(
  work: WorkingRow[],
  ownership: Map<string, string>,
): void {
  for (const w of work) {
    const c = w.candidate;
    if (!c) continue;
    const owner = ownership.get(c.subcategoryCode);
    if (!c.categoryCode) {
      if (owner) {
        c.categoryCode = owner;
        w.normalizations.push(
          `CategoryCode vacío inferido como "${owner}" a partir de la subcategoría ${c.subcategoryCode}`,
        );
      } else {
        w.errors.push(
          'CategoryCode es obligatorio y no se puede inferir de la subcategoría',
        );
      }
    } else if (owner && owner !== c.categoryCode) {
      w.errors.push(
        `La subcategoría ${c.subcategoryCode} no pertenece a la categoría ${c.categoryCode} (pertenece a ${owner})`,
      );
    }
  }
}

/** UpcCode único: prevalece la fila con UpdatedDate más reciente (empate: la primera). */
function rejectDuplicateUpcs(work: WorkingRow[]): void {
  const byUpc = new Map<string, WorkingRow[]>();
  for (const w of work) {
    if (!w.candidate || w.errors.length > 0) continue;
    const group = byUpc.get(w.candidate.upcCode) ?? [];
    group.push(w);
    byUpc.set(w.candidate.upcCode, group);
  }
  for (const group of byUpc.values()) {
    if (group.length < 2) continue;
    const winner = group.reduce((best, w) =>
      w.candidate!.updatedDate > best.candidate!.updatedDate ? w : best,
    );
    for (const loser of group) {
      if (loser === winner) continue;
      const exact = loser.raw.fields.join('|') === winner.raw.fields.join('|');
      loser.errors.push(
        exact
          ? `Fila duplicada exacta de la línea ${winner.raw.lineNumber}`
          : `UpcCode ${loser.candidate!.upcCode} repetido; prevalece la línea ${winner.raw.lineNumber} (UpdatedDate más reciente)`,
      );
    }
  }
}
