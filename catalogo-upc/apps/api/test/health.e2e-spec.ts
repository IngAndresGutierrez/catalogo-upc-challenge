import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp } from './create-test-app';

describe('HU-E2 · GET /health (integración)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('HU-E2 CA-1: responde 200 con el estado de la API y de la BD, sin token ni X-Jwt-Secret', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      api: { status: 'up', version: '0.0.1' },
      database: { status: 'up' },
    });
  });

  it('HU-E2 CA-1: si la BD no responde → 503 con el motivo (el healthcheck de Docker falla)', async () => {
    jest
      .spyOn(app.get(PrismaService), '$queryRaw')
      .mockRejectedValueOnce(new Error("Can't reach database server"));

    const res = await request(app.getHttpServer()).get('/health').expect(503);
    expect(res.body).toMatchObject({
      status: 'error',
      api: { status: 'up' },
      database: { status: 'down', error: "Can't reach database server" },
    });
  });
});
