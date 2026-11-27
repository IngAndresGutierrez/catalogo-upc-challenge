import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { LoadSummary } from '../src/load/load-summary';
import { PasswordCipher } from '../src/common/crypto/password-cipher';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './create-test-app';

describe('HU-01 · Carga inicial (integración)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  // Otras suites pueden crear productos propios: se cuentan los que provienen del CSV.
  const counts = async () => ({
    categories: await prisma.category.count(),
    subcategories: await prisma.subcategory.count(),
    products: await prisma.product.count({
      where: { importRows: { some: {} } },
    }),
    importRows: await prisma.productImportRow.count(),
    users: await prisma.user.count(),
  });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('HU-01 CA-4: POST /load sin token devuelve el resumen de lo cargado', async () => {
    const res = await request(app.getHttpServer()).post('/load').expect(200);

    expect(res.body).toMatchObject({
      totalRows: 120,
      rows: { loaded: 108, normalized: 6, rejected: 6 },
      catalog: { categories: 5, subcategories: 17, products: 114 },
      users: ['admin@prueba.local', 'manager@prueba.local'],
    });
    const summary = res.body as LoadSummary;
    expect(summary.rejected).toHaveLength(6);
    expect(summary.rejected[0]).toEqual({
      line: 10,
      reasons: [expect.stringMatching(/repetido/)],
    });
  });

  it('HU-01 CA-3: todas las filas del CSV quedan registradas tal como vienen', async () => {
    expect(await prisma.productImportRow.count()).toBe(120);
    const scientific = await prisma.productImportRow.findUniqueOrThrow({
      where: { lineNumber: 39 },
    });
    expect(scientific).toMatchObject({ status: 'REJECTED', productId: null });
    expect(scientific.rawLine).toContain('4.24E+11');
  });

  it('HU-01 CA-1: desde una Categoría se ven sus SubCategorías y desde una SubCategoría sus productos y su Categoría', async () => {
    const lac = await prisma.category.findUniqueOrThrow({
      where: { code: 'LAC' },
      include: { subcategories: { orderBy: { code: 'asc' } } },
    });
    expect(lac.subcategories.map((s) => s.code)).toEqual([
      'LAC-LEC',
      'LAC-QUE',
      'LAC-YOG',
    ]);

    const jugos = await prisma.subcategory.findUniqueOrThrow({
      where: { code: 'BEB-JUG' },
      include: { category: true, products: true },
    });
    expect(jugos.category.code).toBe('BEB');
    expect(jugos.products.length).toBeGreaterThan(0);
  });

  it('HU-01 CA-2: un producto pertenece a una sola SubCategoría (FK obligatoria)', async () => {
    const product = await prisma.product.findFirstOrThrow({
      include: { subcategory: true },
    });
    expect(product.subcategory.code).toEqual(expect.any(String));

    await expect(
      prisma.product.create({
        data: {
          upcCode: 999999999993n,
          subcategoryId: 999999,
          dateAdded: new Date(),
          updatedDate: new Date(),
          addedBy: 'test',
          modifiedBy: 'test',
        },
      }),
    ).rejects.toThrow();
  });

  it('D-04: el UPC se guarda numérico sin perder el cero inicial al formatearlo', async () => {
    const water = await prisma.product.findUniqueOrThrow({
      where: { upcCode: 10433218194n },
    });
    expect(water.upcDescription).toBe('Agua Mineral 1.5L');
  });

  it('HU-01 CA-5: ejecutar la carga de nuevo no duplica información', async () => {
    const before = await counts();
    await request(app.getHttpServer()).post('/load').expect(200);
    expect(await counts()).toEqual(before);
    expect(before).toEqual({
      categories: 5,
      subcategories: 17,
      products: 114,
      importRows: 120,
      users: 2,
    });
  });

  it('HU-01 CA-5: dos cargas simultáneas tampoco duplican (advisory lock)', async () => {
    const before = await prisma.product.count();
    await Promise.all([
      request(app.getHttpServer()).post('/load').expect(200),
      request(app.getHttpServer()).post('/load').expect(200),
    ]);
    expect(await prisma.product.count()).toBe(before);
    expect((await counts()).products).toBe(114);
  });

  it('HU-01 CA-6: existen admin y manager con su rol y la contraseña legible por soporte (cifrada)', async () => {
    const cipher = app.get(PasswordCipher);
    const users = await prisma.user.findMany({ orderBy: { username: 'asc' } });

    expect(users.map(({ username, role }) => ({ username, role }))).toEqual([
      { username: 'admin@prueba.local', role: 'admin' },
      { username: 'manager@prueba.local', role: 'manager' },
    ]);
    expect(users[0].passwordEncrypted).not.toContain('Admin123!');
    expect(cipher.decrypt(users[0].passwordEncrypted)).toBe('Admin123!');
    expect(cipher.decrypt(users[1].passwordEncrypted)).toBe('Manager123!');
  });
});
