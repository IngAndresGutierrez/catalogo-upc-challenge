import { PrismaService } from '../prisma/prisma.service';
import { HealthService } from './health.service';

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

function serviceWith(queryRaw: () => Promise<unknown>, timeoutMs = 2_000) {
  const prisma = { $queryRaw: jest.fn(queryRaw) } as unknown as PrismaService;
  return new HealthService(prisma, { timeoutMs, version: '1.2.3' });
}

describe('HealthService (HU-E2)', () => {
  it('BD arriba → status ok, con el estado de la API y la latencia de la BD', async () => {
    const report = await serviceWith(() =>
      Promise.resolve([{ '?column?': 1 }]),
    ).check();

    expect(report).toEqual({
      status: 'ok',
      timestamp: expect.stringMatching(ISO_UTC),
      api: {
        status: 'up',
        uptimeSeconds: expect.any(Number),
        version: '1.2.3',
      },
      database: { status: 'up', latencyMs: expect.any(Number) },
    });
    expect(
      report.database.status === 'up' && report.database.latencyMs,
    ).toBeGreaterThanOrEqual(0);
  });

  it('BD caída → status error y el motivo', async () => {
    const report = await serviceWith(() =>
      Promise.reject(new Error("Can't reach database server at db:5432")),
    ).check();

    expect(report.status).toBe('error');
    expect(report.api.status).toBe('up');
    expect(report.database).toEqual({
      status: 'down',
      error: "Can't reach database server at db:5432",
    });
  });

  it('resume en una línea los errores multilínea de Prisma', async () => {
    const prismaMessage =
      "\nInvalid `prisma.$queryRaw()` invocation:\n\n\nRaw query failed. Code: `N/A`. Message: `Can't reach database server at db`";
    const report = await serviceWith(() =>
      Promise.reject(new Error(prismaMessage)),
    ).check();
    expect(report.database).toEqual({
      status: 'down',
      error:
        "Raw query failed. Code: `N/A`. Message: `Can't reach database server at db`",
    });
  });

  it('BD que no responde a tiempo → down sin dejar colgado el healthcheck', async () => {
    const started = Date.now();
    const report = await serviceWith(() => new Promise(() => {}), 50).check();

    expect(report.database).toEqual({
      status: 'down',
      error: 'La base de datos no respondió en 50 ms',
    });
    expect(Date.now() - started).toBeLessThan(1_000);
  });
});
