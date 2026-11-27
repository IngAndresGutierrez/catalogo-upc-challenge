import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PasswordCipher } from '../common/crypto/password-cipher';
import { Env } from '../config/env';
import { CatalogImportRepository } from './catalog-import.repository';
import { readCsvRows } from './import/csv-reader';
import { buildImportPlan, ImportPlan, PlannedRow } from './import/import-plan';
import { LoadSummary } from './load-summary';
import { SEED_USERS } from './seed-users';

/** Carga inicial del catálogo desde el CSV (HU-01). Reutilizada por POST /load y por `npm run db:load`. */
@Injectable()
export class LoadService {
  private readonly logger = new Logger(LoadService.name);

  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly repository: CatalogImportRepository,
    private readonly cipher: PasswordCipher,
  ) {}

  async run(): Promise<LoadSummary> {
    const csvPath = path.resolve(
      process.cwd(),
      this.config.get('CSV_PATH', { infer: true }),
    );
    const plan = buildImportPlan(readCsvRows(await readFile(csvPath, 'utf8')));

    const users = SEED_USERS.map(({ username, password, role }) => ({
      username,
      role,
      passwordEncrypted: this.cipher.encrypt(password),
    }));
    await this.repository.persist(plan, users);

    const summary = this.summarize(
      path.basename(csvPath),
      plan,
      users.map((u) => u.username),
    );
    this.logger.log(
      `Carga completada: ${JSON.stringify({ rows: summary.rows, catalog: summary.catalog })}`,
    );
    return summary;
  }

  private summarize(
    file: string,
    plan: ImportPlan,
    users: string[],
  ): LoadSummary {
    const byStatus = (status: PlannedRow['status']) =>
      plan.rows.filter((r) => r.status === status);
    const report = (rows: PlannedRow[]) =>
      rows.map((r) => ({ line: r.lineNumber, reasons: r.reasons }));
    return {
      file,
      totalRows: plan.rows.length,
      rows: {
        loaded: byStatus('LOADED').length,
        normalized: byStatus('NORMALIZED').length,
        rejected: byStatus('REJECTED').length,
      },
      catalog: {
        categories: plan.categories.length,
        subcategories: plan.subcategories.length,
        products: plan.products.length,
      },
      users,
      normalized: report(byStatus('NORMALIZED')),
      rejected: report(byStatus('REJECTED')),
    };
  }
}
