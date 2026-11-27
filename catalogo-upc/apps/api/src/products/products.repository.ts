import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ProductRecord } from './product.mapper';

/** Datos que se persisten de un producto (la categoría se deriva de la subcategoría). */
export interface ProductWriteData {
  upcCode: bigint;
  upcDescription: string | null;
  subcategoryId: number;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

/** La BD rechazó el UPC por la restricción UNIQUE (p. ej. dos admins a la vez). */
export class DuplicateUpcError extends Error {
  constructor() {
    super('UpcCode duplicado');
  }
}

const WITH_CATALOG = {
  subcategory: { select: { code: true, category: { select: { code: true } } } },
} as const;

@Injectable()
export class ProductsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Un solo query con la subcategoría y la categoría (sin N+1). */
  findAll(): Promise<ProductRecord[]> {
    return this.prisma.product.findMany({
      include: WITH_CATALOG,
      orderBy: { id: 'asc' },
    });
  }

  findById(id: number): Promise<ProductRecord | null> {
    return this.prisma.product.findUnique({
      where: { id },
      include: WITH_CATALOG,
    });
  }

  async findIdByUpc(upcCode: bigint): Promise<number | null> {
    const found = await this.prisma.product.findUnique({
      where: { upcCode },
      select: { id: true },
    });
    return found?.id ?? null;
  }

  async categoryExists(code: string): Promise<boolean> {
    return (await this.prisma.category.count({ where: { code } })) > 0;
  }

  findSubcategory(code: string) {
    return this.prisma.subcategory.findUnique({
      where: { code },
      select: { id: true, code: true, category: { select: { code: true } } },
    });
  }

  create(data: ProductWriteData): Promise<ProductRecord> {
    return this.translateUniqueViolation(() =>
      this.prisma.product.create({ data, include: WITH_CATALOG }),
    );
  }

  update(id: number, data: ProductWriteData): Promise<ProductRecord> {
    return this.translateUniqueViolation(() =>
      this.prisma.product.update({
        where: { id },
        data,
        include: WITH_CATALOG,
      }),
    );
  }

  async delete(id: number): Promise<void> {
    await this.prisma.product.delete({ where: { id } });
  }

  private async translateUniqueViolation<T>(
    operation: () => Promise<T>,
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new DuplicateUpcError();
      }
      throw error;
    }
  }
}
