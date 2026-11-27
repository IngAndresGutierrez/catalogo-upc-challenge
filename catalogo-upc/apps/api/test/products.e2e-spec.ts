import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../src/prisma/prisma.service';
import { ProductsRepository } from '../src/products/products.repository';
import { ProductResponse } from '../src/products/product-response';
import { createTestApp } from './create-test-app';
import { loginAs, readHeaders, SECRET, USERS } from './helpers';

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const NOW = '2026-11-27T10:00:00Z';
const LATER = '2026-11-28T09:30:00Z';

describe('HU-02 · CRUD de productos (integración)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let manager: string;
  const http = () => request(app.getHttpServer());

  /** Payload válido de creación; el token va en el body (PDF §7). */
  const newProduct = (
    upcCode: string,
    overrides: Record<string, unknown> = {},
  ) => ({
    token: admin,
    upcCode,
    upcDescription: 'Producto de prueba',
    categoryCode: 'BEB',
    subcategoryCode: 'BEB-JUG',
    dateAdded: NOW,
    updatedDate: NOW,
    addedBy: USERS.admin.username,
    modifiedBy: USERS.admin.username,
    ...overrides,
  });

  const createdIds: number[] = [];
  const create = async (
    upcCode: string,
    overrides: Record<string, unknown> = {},
  ) => {
    const product = (
      await http()
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send(newProduct(upcCode, overrides))
        .expect(201)
    ).body as ProductResponse;
    createdIds.push(product.id);
    return product;
  };

  beforeAll(async () => {
    app = await createTestApp();
    await http().post('/load').expect(200);
    admin = await loginAs(app, 'admin');
    manager = await loginAs(app, 'manager');
  });

  afterAll(async () => {
    // La suite deja la BD como la encontró: las demás no deben ver sus productos.
    await app
      .get(PrismaService)
      .product.deleteMany({ where: { id: { in: createdIds } } });
    await app.close();
  });

  describe('consultar', () => {
    it('HU-02 CA-1: GET /products devuelve todos los productos con los campos de la tabla', async () => {
      const res = await http()
        .get('/products')
        .set(readHeaders(manager))
        .expect(200);
      const products = res.body as ProductResponse[];

      expect(products.length).toBeGreaterThanOrEqual(114);
      for (const p of products) {
        expect(p.upcCode).toMatch(/^\d{12}$/);
        expect(p.dateAdded).toMatch(ISO_UTC);
        expect(p.updatedDate).toMatch(ISO_UTC);
        expect(p.categoryCode).toBeTruthy();
        expect(p.subcategoryCode).toBeTruthy();
      }
      expect(products.find((p) => p.upcCode === '010433218194')).toMatchObject({
        upcDescription: 'Agua Mineral 1.5L',
        categoryCode: 'BEB',
        subcategoryCode: 'BEB-AGU',
      });
    });

    it('HU-02 CA-2: GET /products/:id devuelve toda la información', async () => {
      const [first] = (await http().get('/products').set(readHeaders(admin)))
        .body as ProductResponse[];
      const res = await http()
        .get(`/products/${first.id}`)
        .set(readHeaders(admin))
        .expect(200);
      expect(Object.keys(res.body).sort()).toEqual(
        [
          'id',
          'upcCode',
          'upcDescription',
          'categoryCode',
          'subcategoryCode',
          'dateAdded',
          'updatedDate',
          'addedBy',
          'modifiedBy',
        ].sort(),
      );
      expect(res.body).toEqual(first);
    });
  });

  describe('HU-02 CA-3: id inexistente → 404 con mensaje claro', () => {
    const message = 'El producto 999999 no existe';

    it('al consultar', async () => {
      const res = await http()
        .get('/products/999999')
        .set(readHeaders(admin))
        .expect(404);
      expect(res.body.message).toBe(message);
    });

    it('al editar (PUT y PATCH)', async () => {
      await http()
        .put('/products/999999')
        .set('X-Jwt-Secret', SECRET)
        .send(newProduct('795106933306'))
        .expect(404);
      await http()
        .patch('/products/999999')
        .set('X-Jwt-Secret', SECRET)
        .send({
          token: admin,
          updatedDate: NOW,
          modifiedBy: USERS.admin.username,
        })
        .expect(404);
    });

    it('al eliminar (DELETE y GET /delete)', async () => {
      const res = await http()
        .delete('/products/999999')
        .set('X-Jwt-Secret', SECRET)
        .send({ token: admin })
        .expect(404);
      expect(res.body.message).toBe(message);
      await http()
        .get('/products/999999/delete')
        .set(readHeaders(admin))
        .expect(404);
    });

    it('un id que no es entero positivo → 400', async () => {
      const res = await http()
        .get('/products/abc')
        .set(readHeaders(admin))
        .expect(400);
      expect(res.body.message).toBe('El id debe ser un número entero positivo');
    });
  });

  describe('crear', () => {
    it('HU-02 CA-4: sin upcCode, categoryCode ni subcategoryCode → 400 indicando cada campo', async () => {
      const res = await http()
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send(
          newProduct('', {
            upcCode: undefined,
            categoryCode: undefined,
            subcategoryCode: '',
          }),
        )
        .expect(400);
      expect(res.body.fields).toEqual({
        upcCode: 'upcCode es obligatorio',
        categoryCode: 'categoryCode es obligatorio',
        subcategoryCode: 'subcategoryCode es obligatorio',
      });
    });

    it('HU-02 CA-4: upcCode sin 12 dígitos → 400', async () => {
      const res = await http()
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send(newProduct('12345'))
        .expect(400);
      expect(res.body.fields).toEqual({
        upcCode: 'upcCode debe tener exactamente 12 dígitos',
      });
    });

    it('HU-02 CA-5: UPC que ya existe → 409 indicando el campo', async () => {
      const res = await http()
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send(newProduct('795106933306'))
        .expect(409);
      expect(res.body.fields).toEqual({
        upcCode: 'El UpcCode 795106933306 ya existe en el catálogo',
      });
    });

    it('HU-02 CA-6: la subcategoría debe pertenecer a la categoría → 400', async () => {
      const res = await http()
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send(
          newProduct('900000000001', {
            categoryCode: 'BEB',
            subcategoryCode: 'LAC-LEC',
          }),
        )
        .expect(400);
      expect(res.body.fields).toEqual({
        subcategoryCode:
          'La subcategoría LAC-LEC no pertenece a la categoría BEB',
      });
    });

    it('HU-02 CA-7: guarda la auditoría tal como la envía el Front', async () => {
      const created = await create('900000000002');
      expect(created).toMatchObject({
        upcCode: '900000000002',
        categoryCode: 'BEB',
        subcategoryCode: 'BEB-JUG',
        dateAdded: NOW,
        updatedDate: NOW,
        addedBy: USERS.admin.username,
        modifiedBy: USERS.admin.username,
      });
      const stored = await http()
        .get(`/products/${created.id}`)
        .set(readHeaders(admin))
        .expect(200);
      expect(stored.body).toEqual(created);
    });

    it('HU-02 CA-7 / D-15: la auditoría debe corresponder al usuario de la sesión', async () => {
      const res = await http()
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send(
          newProduct('900000000003', {
            addedBy: 'alguien',
            modifiedBy: 'alguien',
          }),
        )
        .expect(400);
      expect(Object.keys(res.body.fields)).toEqual(['addedBy', 'modifiedBy']);
    });

    it('las fechas deben ser UTC ISO 8601', async () => {
      const res = await http()
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send(newProduct('900000000004', { dateAdded: '15/03/2026 10:00' }))
        .expect(400);
      expect(res.body.fields.dateAdded).toBe(
        'dateAdded debe ser una fecha UTC ISO 8601 (ej. 2026-01-15T14:30:00Z)',
      );
    });

    it('rechaza campos desconocidos', async () => {
      await http()
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send(newProduct('900000000005', { precio: 10 }))
        .expect(400);
    });
  });

  describe('editar', () => {
    it('HU-02 CA-7: PUT reemplaza el producto y registra la modificación', async () => {
      const created = await create('900000000010');
      const res = await http()
        .put(`/products/${created.id}`)
        .set('X-Jwt-Secret', SECRET)
        .send(
          newProduct('900000000010', {
            upcDescription: 'Editado',
            categoryCode: 'LAC',
            subcategoryCode: 'LAC-LEC',
            updatedDate: LATER,
          }),
        )
        .expect(200);
      expect(res.body).toMatchObject({
        id: created.id,
        upcDescription: 'Editado',
        categoryCode: 'LAC',
        subcategoryCode: 'LAC-LEC',
        dateAdded: NOW,
        updatedDate: LATER,
      });
    });

    it('PATCH actualiza solo lo enviado', async () => {
      const created = await create('900000000011');
      const res = await http()
        .patch(`/products/${created.id}`)
        .set('X-Jwt-Secret', SECRET)
        .send({
          token: admin,
          upcDescription: 'Parcial',
          updatedDate: LATER,
          modifiedBy: USERS.admin.username,
        })
        .expect(200);
      expect(res.body).toMatchObject({
        upcDescription: 'Parcial',
        upcCode: '900000000011',
      });
    });

    it('HU-02 CA-5: no permite cambiar al UPC de otro producto → 409', async () => {
      const created = await create('900000000012');
      await http()
        .put(`/products/${created.id}`)
        .set('X-Jwt-Secret', SECRET)
        .send(newProduct('795106933306', { updatedDate: LATER }))
        .expect(409);
    });

    it('D-15: no permite reescribir dateAdded', async () => {
      const created = await create('900000000013');
      const res = await http()
        .put(`/products/${created.id}`)
        .set('X-Jwt-Secret', SECRET)
        .send(
          newProduct('900000000013', {
            dateAdded: '2020-01-01T00:00:00Z',
            updatedDate: LATER,
          }),
        )
        .expect(400);
      expect(res.body.fields).toEqual({
        dateAdded: 'dateAdded no se puede modificar',
      });
    });
  });

  describe('HU-02 CA-8: eliminar', () => {
    it('DELETE /products/:id → 204 y deja de existir', async () => {
      const created = await create('900000000020');
      await http()
        .delete(`/products/${created.id}`)
        .set('X-Jwt-Secret', SECRET)
        .send({ token: admin })
        .expect(204);
      await http()
        .get(`/products/${created.id}`)
        .set(readHeaders(admin))
        .expect(404);
    });

    it('GET /products/:id/delete (contrato del PDF, token Bearer) → 204', async () => {
      const created = await create('900000000021');
      await http()
        .get(`/products/${created.id}/delete`)
        .set(readHeaders(admin))
        .expect(204);
      await http()
        .get(`/products/${created.id}`)
        .set(readHeaders(admin))
        .expect(404);
    });
  });

  describe('HU-02 CA-9: crear, editar y eliminar llevan el token en el body', () => {
    it('una escritura con el token solo en Bearer → 401', async () => {
      const withoutToken: Record<string, unknown> = newProduct('900000000030');
      delete withoutToken.token;
      await http()
        .post('/products')
        .set(readHeaders(admin))
        .send(withoutToken)
        .expect(401);
    });

    it('el manager con su token en el body → 403 (HU-03 CA-5 sobre endpoints reales)', async () => {
      await http()
        .post('/products')
        .set('X-Jwt-Secret', SECRET)
        .send(newProduct('900000000031', { token: manager }))
        .expect(403);
    });
  });

  it('HU-02 CA-10: un error inesperado responde 500 con el detalle técnico completo', async () => {
    const failure = Object.assign(
      new Error('Connection terminated unexpectedly'),
      {
        code: 'ECONNRESET',
      },
    );
    jest
      .spyOn(app.get(ProductsRepository), 'findAll')
      .mockRejectedValueOnce(failure);

    const res = await http()
      .get('/products')
      .set(readHeaders(admin))
      .expect(500);
    expect(res.body).toMatchObject({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Connection terminated unexpectedly',
      path: '/products',
      detail: {
        name: 'Error',
        code: 'ECONNRESET',
        message: 'Connection terminated unexpectedly',
        stack: expect.stringContaining('Connection terminated unexpectedly'),
      },
    });
  });
});
