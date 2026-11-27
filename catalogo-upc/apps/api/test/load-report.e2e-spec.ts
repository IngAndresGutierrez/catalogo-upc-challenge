import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import type { ImportReport } from '../src/load/report/import-report';
import { createTestApp } from './create-test-app';
import { loginAs, readHeaders, SECRET } from './helpers';

describe('MEJ-02 · GET /load/report (integración)', () => {
  let app: INestApplication<App>;
  let manager: string;
  const http = () => request(app.getHttpServer());
  const report = async () =>
    (await http().get('/load/report').set(readHeaders(manager)).expect(200))
      .body as ImportReport;

  beforeAll(async () => {
    app = await createTestApp();
    await http().post('/load').expect(200);
    manager = await loginAs(app, 'manager');
  });

  afterAll(async () => {
    await app.close();
  });

  it('R-1: devuelve el resumen y las 120 filas ordenadas por línea', async () => {
    const { summary, rows } = await report();
    expect(summary).toMatchObject({
      totalRows: 120,
      loaded: 108,
      normalized: 6,
      rejected: 6,
    });
    expect(summary.lastLoadedAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/,
    );
    expect(rows).toHaveLength(120);
    expect(rows.map((r) => r.lineNumber)).toEqual(
      Array.from({ length: 120 }, (_, i) => i + 2),
    );
  });

  it('R-2: una fila rechazada trae el motivo y el texto original, sin producto', async () => {
    const line39 = (await report()).rows.find((r) => r.lineNumber === 39)!;
    expect(line39).toMatchObject({
      sourceId: '104',
      status: 'REJECTED',
      product: null,
    });
    expect(line39.reasons.join(' ')).toMatch(/notación científica/);
    expect(line39.rawLine).toContain('4.24E+11');
  });

  it('R-2: una fila normalizada trae la corrección y el producto vinculado', async () => {
    const line45 = (await report()).rows.find((r) => r.lineNumber === 45)!;
    expect(line45.status).toBe('NORMALIZED');
    expect(line45.reasons.join(' ')).toMatch(/letra O por cero/);
    expect(line45.product).toEqual({
      id: expect.any(Number),
      upcCode: '328710122691',
    });
  });

  it('R-1: volver a cargar actualiza la fecha de la última carga', async () => {
    const before = (await report()).summary.lastLoadedAt!;
    await new Promise((resolve) => setTimeout(resolve, 1_100));
    await http().post('/load').expect(200);
    const after = (await report()).summary.lastLoadedAt!;
    expect(after > before).toBe(true);
  });

  it('R-3: requiere token (401) y el manager puede consultarlo', async () => {
    await http().get('/load/report').set('X-Jwt-Secret', SECRET).expect(401);
    await http().get('/load/report').set(readHeaders(manager)).expect(200);
  });
});
