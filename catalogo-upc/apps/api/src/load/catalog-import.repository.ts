import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { UserRole } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { ImportPlan } from './import/import-plan';

export interface SeedUser {
  username: string;
  passwordEncrypted: string;
  role: UserRole;
}

/** Clave del advisory lock: evita que dos cargas simultáneas se pisen. */
const LOAD_LOCK_KEY = 'catalog-initial-load';

/**
 * Persiste el plan de importación en una sola transacción, de forma idempotente
 * (upsert por clave natural): ejecutarla N veces deja el mismo estado (HU-01 CA-5).
 */
@Injectable()
export class CatalogImportRepository {
  constructor(private readonly prisma: PrismaService) {}

  async persist(plan: ImportPlan, users: SeedUser[]): Promise<void> {
    await this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${LOAD_LOCK_KEY}))`;

        const categoryIds = await this.upsertCategories(tx, plan.categories);
        const subcategoryIds = await this.upsertSubcategories(
          tx,
          plan,
          categoryIds,
        );
        const productIds = await this.upsertProducts(tx, plan, subcategoryIds);
        await this.upsertImportRows(tx, plan, productIds);
        await this.upsertUsers(tx, users);
      },
      { timeout: 60_000, maxWait: 60_000 },
    );
  }

  private async upsertCategories(
    tx: Prisma.TransactionClient,
    codes: string[],
  ) {
    const ids = new Map<string, number>();
    for (const code of codes) {
      const { id } = await tx.category.upsert({
        where: { code },
        create: { code },
        update: {},
      });
      ids.set(code, id);
    }
    return ids;
  }

  private async upsertSubcategories(
    tx: Prisma.TransactionClient,
    plan: ImportPlan,
    categoryIds: Map<string, number>,
  ) {
    const ids = new Map<string, number>();
    for (const { code, categoryCode } of plan.subcategories) {
      const categoryId = categoryIds.get(categoryCode)!;
      const { id } = await tx.subcategory.upsert({
        where: { code },
        create: { code, categoryId },
        update: { categoryId },
      });
      ids.set(code, id);
    }
    return ids;
  }

  private async upsertProducts(
    tx: Prisma.TransactionClient,
    plan: ImportPlan,
    subcategoryIds: Map<string, number>,
  ) {
    const ids = new Map<bigint, number>();
    for (const planned of plan.products) {
      const data = {
        upcCode: planned.upcCode,
        upcDescription: planned.upcDescription,
        dateAdded: planned.dateAdded,
        updatedDate: planned.updatedDate,
        addedBy: planned.addedBy,
        modifiedBy: planned.modifiedBy,
        subcategoryId: subcategoryIds.get(planned.subcategoryCode)!,
      };
      const { id } = await tx.product.upsert({
        where: { upcCode: planned.upcCode },
        create: data,
        update: data,
      });
      ids.set(planned.upcCode, id);
    }
    return ids;
  }

  private async upsertImportRows(
    tx: Prisma.TransactionClient,
    plan: ImportPlan,
    productIds: Map<bigint, number>,
  ) {
    for (const { upcCode, lineNumber, ...row } of plan.rows) {
      const data = {
        ...row,
        lineNumber,
        productId: upcCode === null ? null : (productIds.get(upcCode) ?? null),
      };
      // Cada carga actualiza importedAt: el reporte muestra la fecha de la última (MEJ-02).
      await tx.productImportRow.upsert({
        where: { lineNumber },
        create: data,
        update: { ...data, importedAt: new Date() },
      });
    }
  }

  private async upsertUsers(tx: Prisma.TransactionClient, users: SeedUser[]) {
    for (const user of users) {
      await tx.user.upsert({
        where: { username: user.username },
        create: user,
        update: { passwordEncrypted: user.passwordEncrypted, role: user.role },
      });
    }
  }
}
