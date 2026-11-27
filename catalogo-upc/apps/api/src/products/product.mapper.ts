import { toIsoUtc } from '../common/dates/iso-utc';
import { formatUpc } from '../common/upc/upc';
import { ProductResponse } from './product-response';

/** Forma mínima que el mapper necesita del registro (producto + subcategoría + categoría). */
export interface ProductRecord {
  id: number;
  upcCode: bigint;
  upcDescription: string | null;
  subcategoryId: number;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
  subcategory: { code: string; category: { code: string } };
}

export function toProductResponse(record: ProductRecord): ProductResponse {
  return {
    id: record.id,
    upcCode: formatUpc(record.upcCode),
    upcDescription: record.upcDescription,
    categoryCode: record.subcategory.category.code,
    subcategoryCode: record.subcategory.code,
    dateAdded: toIsoUtc(record.dateAdded),
    updatedDate: toIsoUtc(record.updatedDate),
    addedBy: record.addedBy,
    modifiedBy: record.modifiedBy,
  };
}
