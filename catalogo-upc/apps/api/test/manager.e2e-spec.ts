import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { ProductResponse } from '../src/products/product-response';
import { createTestApp } from './create-test-app';
import { loginAs, readHeaders, SECRET, USERS } from './helpers';

describe('HU-04 · Consulta de productos con rol manager (integración)', () => {
  let app: INestApplication<App>;
  let manager: string;
  let product: ProductResponse;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
    await http().post('/load').expect(200);
    manager = await loginAs(app, 'manager');
    const list = await http().get('/products').set(readHeaders(manager));
    product = (list.body as ProductResponse[])[0];
  });

  afterAll(async () => {
    await app.close();
  });

  it('HU-04 CA-1: el manager consulta el listado con el mismo endpoint que el admin', async () => {
    const res = await http()
      .get('/products')
      .set(readHeaders(manager))
      .expect(200);
    expect((res.body as ProductResponse[]).length).toBeGreaterThanOrEqual(114);
  });

  it('HU-04 CA-2: el manager consulta el detalle', async () => {
    const res = await http()
      .get(`/products/${product.id}`)
      .set(readHeaders(manager))
      .expect(200);
    expect(res.body).toEqual(product);
  });

  it('HU-04 CA-2: el manager consulta las categorías del formulario', async () => {
    await http().get('/categories').set(readHeaders(manager)).expect(200);
    await http()
      .get('/categories/BEB/subcategories')
      .set(readHeaders(manager))
      .expect(200);
  });

  describe('HU-04 CA-4: crear, editar o eliminar directo en la API → 403 y nada cambia', () => {
    const body = () => ({
      token: manager,
      upcCode: '900000000400',
      upcDescription: 'Intento del manager',
      categoryCode: 'BEB',
      subcategoryCode: 'BEB-JUG',
      dateAdded: '2026-11-27T10:00:00Z',
      updatedDate: '2026-11-27T10:00:00Z',
      addedBy: USERS.manager.username,
      modifiedBy: USERS.manager.username,
    });

    afterEach(async () => {
      // El producto consultado sigue igual tras cada intento.
      const res = await http()
        .get(`/products/${product.id}`)
        .set(readHeaders(manager))
        .expect(200);
      expect(res.body).toEqual(product);
    });

    it('crear (POST)', async () => {
      const res = await http()
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send(body())
        .expect(403);
      expect(res.body).toMatchObject({
        statusCode: 403,
        message: 'El rol manager no tiene permiso para esta acción',
      });
      await http()
        .get('/products')
        .set(readHeaders(manager))
        .expect(200)
        .expect((r) =>
          expect(
            (r.body as ProductResponse[]).some(
              (p) => p.upcCode === '900000000400',
            ),
          ).toBe(false),
        );
    });

    it('editar (PUT y PATCH)', async () => {
      await http()
        .put(`/products/${product.id}`)
        .set('X-Jwt-Secret', SECRET)
        .send({ ...body(), upcCode: product.upcCode })
        .expect(403);
      await http()
        .patch(`/products/${product.id}`)
        .set('X-Jwt-Secret', SECRET)
        .send({
          token: manager,
          upcDescription: 'x',
          updatedDate: '2026-11-28T10:00:00Z',
          modifiedBy: USERS.manager.username,
        })
        .expect(403);
    });

    it('eliminar (DELETE y GET /delete del PDF)', async () => {
      await http()
        .delete(`/products/${product.id}`)
        .set('X-Jwt-Secret', SECRET)
        .send({ token: manager })
        .expect(403);
      await http()
        .get(`/products/${product.id}/delete`)
        .set(readHeaders(manager))
        .expect(403);
    });
  });
});
