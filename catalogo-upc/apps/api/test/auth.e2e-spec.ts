import {
  Body,
  Controller,
  Delete,
  Get,
  INestApplication,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { Roles } from '../src/auth/decorators/roles.decorator';
import { createTestApp } from './create-test-app';

const SECRET = process.env.JWT_SECRET ?? '';
const ADMIN = { username: 'admin@prueba.local', password: 'Admin123!' };
const MANAGER = { username: 'manager@prueba.local', password: 'Manager123!' };

/** Endpoints de escritura de prueba: CA-5 se valida antes de que existan los de productos (HU-02). */
@Controller('__probe')
class ProbeController {
  @Get()
  read() {
    return { ok: true };
  }

  @Post()
  @Roles('admin')
  create(@Body() body: Record<string, unknown>) {
    return { received: body };
  }

  @Put(':id')
  @Roles('admin')
  replace() {
    return { ok: true };
  }

  @Patch(':id')
  @Roles('admin')
  update() {
    return { ok: true };
  }

  @Delete(':id')
  @Roles('admin')
  remove() {
    return { ok: true };
  }
}

describe('HU-03 · Autenticación (integración)', () => {
  let app: INestApplication<App>;
  const http = () => request(app.getHttpServer());

  const login = (credentials: { username: string; password: string }) =>
    http().get('/auth/login').query(credentials).set('X-Jwt-Secret', SECRET);

  const tokenOf = async (credentials: { username: string; password: string }) =>
    (await login(credentials).expect(200)).body.accessToken as string;

  beforeAll(async () => {
    app = await createTestApp({ controllers: [ProbeController] });
    await http().post('/load').expect(200);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /auth/login', () => {
    it('HU-03 CA-1: credenciales válidas → { accessToken } HS256 con el rol', async () => {
      const res = await login(ADMIN).expect(200);

      expect(Object.keys(res.body)).toEqual(['accessToken']);
      const [header, payload] = (res.body.accessToken as string)
        .split('.')
        .slice(0, 2)
        .map((part) => JSON.parse(Buffer.from(part, 'base64url').toString()));
      expect(header.alg).toBe('HS256');
      expect(payload).toMatchObject({
        username: 'admin@prueba.local',
        role: 'admin',
      });
      expect(payload.exp).toBeUndefined();
    });

    it('HU-03 CA-1: el manager recibe un token con su rol', async () => {
      const token = await tokenOf(MANAGER);
      expect(
        JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString())
          .role,
      ).toBe('manager');
    });

    it('HU-03 CA-1: el login también exige X-Jwt-Secret (D-08)', async () => {
      const res = await http().get('/auth/login').query(ADMIN).expect(401);
      expect(res.body.message).toBe('Falta el header X-Jwt-Secret');
    });

    it('HU-03 CA-2: usuario inexistente → 401 que indica que el usuario no existe', async () => {
      const res = await login({
        username: 'nadie@prueba.local',
        password: 'x',
      }).expect(401);
      expect(res.body).toMatchObject({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'El usuario nadie@prueba.local no existe',
        path: '/auth/login',
      });
    });

    it('HU-03 CA-2: contraseña incorrecta → 401 que indica que la contraseña es incorrecta', async () => {
      const res = await login({ ...ADMIN, password: 'incorrecta' }).expect(401);
      expect(res.body.message).toBe('La contraseña es incorrecta');
    });

    it('sin username ni password → 400 con el detalle por campo', async () => {
      const res = await http()
        .get('/auth/login')
        .set('X-Jwt-Secret', SECRET)
        .expect(400);
      expect(res.body.fields).toEqual({
        username: 'username es obligatorio',
        password: 'password es obligatorio',
      });
    });

    it('el path del error no expone las credenciales de la query (T-04)', async () => {
      const res = await login({ ...ADMIN, password: 'Secreta-XYZ-987' }).expect(
        401,
      );
      expect(res.body.path).toBe('/auth/login');
      expect(JSON.stringify(res.body)).not.toContain('Secreta-XYZ-987');
    });
  });

  describe('HU-03 CA-3: categorías sin token o con token inválido → 401', () => {
    it('sin token', async () => {
      const res = await http()
        .get('/categories')
        .set('X-Jwt-Secret', SECRET)
        .expect(401);
      expect(res.body.message).toBe(
        'Falta el token en el header Authorization: Bearer',
      );
    });

    it('con un token inválido', async () => {
      await http()
        .get('/categories')
        .set('X-Jwt-Secret', SECRET)
        .set('Authorization', 'Bearer no-es-un-jwt')
        .expect(401);
    });

    it('con un token de admin fabricado con otro secreto', async () => {
      const forged = new JwtService({ secret: 'secreto-del-atacante' }).sign({
        sub: 1,
        username: 'admin@prueba.local',
        role: 'admin',
      });
      await http()
        .get('/categories')
        .set('X-Jwt-Secret', SECRET)
        .set('Authorization', `Bearer ${forged}`)
        .expect(401);
      await http()
        .get('/categories')
        .set('X-Jwt-Secret', 'secreto-del-atacante')
        .set('Authorization', `Bearer ${forged}`)
        .expect(401);
    });

    it('con token válido pero sin X-Jwt-Secret', async () => {
      const token = await tokenOf(ADMIN);
      await http()
        .get('/categories')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);
    });

    it('con token válido y X-Jwt-Secret → 200', async () => {
      const token = await tokenOf(MANAGER);
      await http()
        .get('/categories')
        .set('X-Jwt-Secret', SECRET)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);
    });
  });

  describe('HU-03 CA-5: el manager no puede crear, editar ni eliminar → 403', () => {
    let managerToken: string;
    let adminToken: string;

    beforeAll(async () => {
      managerToken = await tokenOf(MANAGER);
      adminToken = await tokenOf(ADMIN);
    });

    it.each([
      ['post', '/__probe'],
      ['put', '/__probe/1'],
      ['patch', '/__probe/1'],
      ['delete', '/__probe/1'],
    ] as const)(
      '%s %s con token de manager en el body → 403',
      async (method, url) => {
        const res = await http()
          [method](url)
          .set('X-Jwt-Secret', SECRET)
          .send({ token: managerToken })
          .expect(403);
        expect(res.body.message).toBe(
          'El rol manager no tiene permiso para esta acción',
        );
      },
    );

    it('el manager sí puede consultar (GET)', async () => {
      await http()
        .get('/__probe')
        .set('X-Jwt-Secret', SECRET)
        .set('Authorization', `Bearer ${managerToken}`)
        .expect(200);
    });

    it('el admin puede escribir; el token viaja en el body y no llega al handler (D-09)', async () => {
      const res = await http()
        .post('/__probe')
        .set('X-Jwt-Secret', SECRET)
        .send({ token: adminToken, upcCode: '795106933306' })
        .expect(201);
      expect(res.body.received).toEqual({ upcCode: '795106933306' });
    });

    it('una escritura con el token solo en Bearer → 401 (debe ir en el body)', async () => {
      await http()
        .post('/__probe')
        .set('X-Jwt-Secret', SECRET)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({})
        .expect(401);
    });
  });

  describe('GET /categories (solo lectura, alimenta el formulario de HU-02)', () => {
    let auth: Record<string, string>;
    beforeAll(async () => {
      auth = {
        'X-Jwt-Secret': SECRET,
        Authorization: `Bearer ${await tokenOf(MANAGER)}`,
      };
    });

    it('lista las categorías ordenadas', async () => {
      const res = await http().get('/categories').set(auth).expect(200);
      expect(res.body).toEqual(
        ['BEB', 'LAC', 'LIM', 'PAN', 'SNK'].map((code) => ({ code })),
      );
    });

    it('lista las subcategorías de una categoría', async () => {
      const res = await http()
        .get('/categories/LAC/subcategories')
        .set(auth)
        .expect(200);
      expect(res.body).toEqual([
        { code: 'LAC-LEC', categoryCode: 'LAC' },
        { code: 'LAC-QUE', categoryCode: 'LAC' },
        { code: 'LAC-YOG', categoryCode: 'LAC' },
      ]);
    });

    it('acepta el código sin distinguir mayúsculas', async () => {
      const res = await http()
        .get('/categories/lac/subcategories')
        .set(auth)
        .expect(200);
      expect(res.body).toHaveLength(3);
    });

    it('categoría inexistente → 404 con mensaje claro', async () => {
      const res = await http()
        .get('/categories/XYZ/subcategories')
        .set(auth)
        .expect(404);
      expect(res.body.message).toBe('La categoría XYZ no existe');
    });
  });
});
