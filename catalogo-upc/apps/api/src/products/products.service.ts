import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { formatUpc, toUpcBigInt } from '../common/upc/upc';
import { toProductResponse } from './product.mapper';
import { ProductResponse } from './product-response';
import {
  DuplicateUpcError,
  ProductsRepository,
  ProductWriteData,
} from './products.repository';

/** Datos de entrada ya validados en formato por los DTO. */
export interface ProductInput {
  upcCode: string;
  upcDescription?: string | null;
  categoryCode: string;
  subcategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

/** PATCH: todo opcional salvo la auditoría de la modificación (D-17). */
export type ProductPatch = Partial<ProductInput> &
  Pick<ProductInput, 'updatedDate' | 'modifiedBy'>;

type FieldErrors = Record<string, string>;

/** Reglas de negocio del catálogo (PDF §6) y de la auditoría (D-15). */
@Injectable()
export class ProductsService {
  constructor(private readonly repository: ProductsRepository) {}

  async findAll(): Promise<ProductResponse[]> {
    return (await this.repository.findAll()).map(toProductResponse);
  }

  async findOne(id: number): Promise<ProductResponse> {
    return toProductResponse(await this.getExisting(id));
  }

  async create(input: ProductInput, user: AuthUser): Promise<ProductResponse> {
    const errors: FieldErrors = {};
    if (input.addedBy !== user.username)
      errors.addedBy = sessionUserMessage('addedBy', user);
    if (input.modifiedBy !== user.username) {
      errors.modifiedBy = sessionUserMessage('modifiedBy', user);
    }
    const data = await this.prepare(input, errors);
    await this.assertUpcAvailable(data.upcCode);
    return this.persist(data.upcCode, () => this.repository.create(data));
  }

  async replace(
    id: number,
    input: ProductInput,
    user: AuthUser,
  ): Promise<ProductResponse> {
    const existing = await this.getExisting(id);
    const errors: FieldErrors = {};
    if (input.modifiedBy !== user.username) {
      errors.modifiedBy = sessionUserMessage('modifiedBy', user);
    }
    if (input.dateAdded !== toProductResponse(existing).dateAdded) {
      errors.dateAdded = 'dateAdded no se puede modificar';
    }
    if (input.addedBy !== existing.addedBy)
      errors.addedBy = 'addedBy no se puede modificar';
    const data = await this.prepare(input, errors);
    await this.assertUpcAvailable(data.upcCode, id);
    return this.persist(data.upcCode, () => this.repository.update(id, data));
  }

  async patch(
    id: number,
    changes: ProductPatch,
    user: AuthUser,
  ): Promise<ProductResponse> {
    const current = toProductResponse(await this.getExisting(id));
    const currentInput: ProductInput = {
      upcCode: current.upcCode,
      upcDescription: current.upcDescription,
      categoryCode: current.categoryCode,
      subcategoryCode: current.subcategoryCode,
      dateAdded: current.dateAdded,
      updatedDate: current.updatedDate,
      addedBy: current.addedBy,
      modifiedBy: current.modifiedBy,
    };
    // Los DTO de clase traen las propiedades no enviadas como undefined: no deben pisar lo guardado.
    const sent = Object.fromEntries(
      Object.entries(changes).filter(([, v]) => v !== undefined),
    );
    return this.replace(id, { ...currentInput, ...sent }, user);
  }

  async remove(id: number): Promise<void> {
    await this.getExisting(id);
    await this.repository.delete(id);
  }

  private async getExisting(id: number) {
    const product = await this.repository.findById(id);
    if (!product) throw new NotFoundException(`El producto ${id} no existe`);
    return product;
  }

  /** Normaliza, valida catálogo y fechas, y lanza un único 400 con todos los campos inválidos. */
  private async prepare(
    input: ProductInput,
    errors: FieldErrors,
  ): Promise<ProductWriteData> {
    const categoryCode = input.categoryCode.trim().toUpperCase();
    const subcategoryCode = input.subcategoryCode.trim().toUpperCase();
    const subcategoryId = await this.resolveSubcategory(
      categoryCode,
      subcategoryCode,
      errors,
    );

    const dateAdded = new Date(input.dateAdded);
    const updatedDate = new Date(input.updatedDate);
    if (updatedDate < dateAdded) {
      errors.updatedDate = 'updatedDate no puede ser anterior a dateAdded';
    }

    if (Object.keys(errors).length > 0 || subcategoryId === null) {
      throw new BadRequestException({
        message: Object.values(errors).join('. '),
        fields: errors,
      });
    }
    return {
      upcCode: toUpcBigInt(input.upcCode),
      upcDescription: input.upcDescription?.trim() || null,
      subcategoryId,
      dateAdded,
      updatedDate,
      addedBy: input.addedBy,
      modifiedBy: input.modifiedBy,
    };
  }

  /** Regla de negocio 3: la subcategoría debe pertenecer a la categoría indicada (HU-02 CA-6). */
  private async resolveSubcategory(
    categoryCode: string,
    subcategoryCode: string,
    errors: FieldErrors,
  ): Promise<number | null> {
    if (!(await this.repository.categoryExists(categoryCode))) {
      errors.categoryCode = `La categoría ${categoryCode} no existe`;
      return null;
    }
    const subcategory = await this.repository.findSubcategory(subcategoryCode);
    if (!subcategory) {
      errors.subcategoryCode = `La subcategoría ${subcategoryCode} no existe`;
      return null;
    }
    if (subcategory.category.code !== categoryCode) {
      errors.subcategoryCode = `La subcategoría ${subcategoryCode} no pertenece a la categoría ${categoryCode}`;
      return null;
    }
    return subcategory.id;
  }

  /** UpcCode único en todo el catálogo (regla 2, HU-02 CA-5). */
  private async assertUpcAvailable(
    upcCode: bigint,
    exceptId?: number,
  ): Promise<void> {
    const ownerId = await this.repository.findIdByUpc(upcCode);
    if (ownerId !== null && ownerId !== exceptId) throw duplicateUpc(upcCode);
  }

  private async persist(
    upcCode: bigint,
    operation: () => Promise<Parameters<typeof toProductResponse>[0]>,
  ): Promise<ProductResponse> {
    try {
      return toProductResponse(await operation());
    } catch (error) {
      if (error instanceof DuplicateUpcError) throw duplicateUpc(upcCode);
      throw error;
    }
  }
}

function sessionUserMessage(field: string, user: AuthUser): string {
  return `${field} debe ser el usuario de la sesión (${user.username})`;
}

function duplicateUpc(upcCode: bigint): ConflictException {
  const message = `El UpcCode ${formatUpc(upcCode)} ya existe en el catálogo`;
  return new ConflictException({ message, fields: { upcCode: message } });
}
