import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { ProductRecord } from './product.mapper';
import {
  DuplicateUpcError,
  ProductsRepository,
  ProductWriteData,
} from './products.repository';
import { ProductInput, ProductsService } from './products.service';

const ADMIN: AuthUser = {
  id: 1,
  username: 'admin@prueba.local',
  role: 'admin',
};

const CATALOG = {
  BEB: ['BEB-JUG', 'BEB-AGU'],
  LAC: ['LAC-LEC'],
};

/** Repositorio en memoria con el mismo contrato que el de Prisma. */
class FakeProductsRepository {
  products: ProductRecord[] = [];
  private nextId = 1;

  private subcategories = Object.entries(CATALOG).flatMap(
    ([category, subs], c) =>
      subs.map((code, s) => ({
        id: c * 10 + s + 1,
        code,
        category: { code: category },
      })),
  );

  findAll = () => Promise.resolve(this.products);
  findById = (id: number) =>
    Promise.resolve(this.products.find((p) => p.id === id) ?? null);
  findIdByUpc = (upc: bigint) =>
    Promise.resolve(this.products.find((p) => p.upcCode === upc)?.id ?? null);
  categoryExists = (code: string) => Promise.resolve(code in CATALOG);
  findSubcategory = (code: string) =>
    Promise.resolve(this.subcategories.find((s) => s.code === code) ?? null);

  create = (data: ProductWriteData) => {
    if (this.products.some((p) => p.upcCode === data.upcCode))
      throw new DuplicateUpcError();
    const record = this.toRecord(this.nextId++, data);
    this.products.push(record);
    return Promise.resolve(record);
  };

  update = (id: number, data: ProductWriteData) => {
    const record = this.toRecord(id, data);
    this.products = this.products.map((p) => (p.id === id ? record : p));
    return Promise.resolve(record);
  };

  delete = (id: number) => {
    this.products = this.products.filter((p) => p.id !== id);
    return Promise.resolve();
  };

  private toRecord(id: number, data: ProductWriteData): ProductRecord {
    const subcategory = this.subcategories.find(
      (s) => s.id === data.subcategoryId,
    )!;
    return { id, ...data, subcategory };
  }
}

const NOW = '2026-11-27T10:00:00Z';
const validInput = (overrides: Partial<ProductInput> = {}): ProductInput => ({
  upcCode: '795106933306',
  upcDescription: 'Jugo de Naranja 1L',
  categoryCode: 'BEB',
  subcategoryCode: 'BEB-JUG',
  dateAdded: NOW,
  updatedDate: NOW,
  addedBy: ADMIN.username,
  modifiedBy: ADMIN.username,
  ...overrides,
});

function fieldsOf(promise: Promise<unknown>) {
  return promise.then(
    () => {
      throw new Error('se esperaba un error');
    },
    (error: BadRequestException | ConflictException) =>
      (error.getResponse() as { fields: Record<string, string> }).fields,
  );
}

describe('ProductsService', () => {
  let repo: FakeProductsRepository;
  let service: ProductsService;

  beforeEach(() => {
    repo = new FakeProductsRepository();
    service = new ProductsService(repo as unknown as ProductsRepository);
  });

  describe('crear', () => {
    it('crea el producto y lo devuelve con UPC de 12 dígitos y fechas ISO', async () => {
      const product = await service.create(
        validInput({ upcCode: '010433218194' }),
        ADMIN,
      );
      expect(product).toEqual({
        id: 1,
        upcCode: '010433218194',
        upcDescription: 'Jugo de Naranja 1L',
        categoryCode: 'BEB',
        subcategoryCode: 'BEB-JUG',
        dateAdded: NOW,
        updatedDate: NOW,
        addedBy: ADMIN.username,
        modifiedBy: ADMIN.username,
      });
    });

    it('normaliza los códigos (mayúsculas, sin espacios) y la descripción vacía a null', async () => {
      const product = await service.create(
        validInput({
          categoryCode: ' beb ',
          subcategoryCode: 'beb-jug',
          upcDescription: '  ',
        }),
        ADMIN,
      );
      expect(product).toMatchObject({
        categoryCode: 'BEB',
        subcategoryCode: 'BEB-JUG',
        upcDescription: null,
      });
    });

    it('HU-02 CA-6: categoría inexistente → 400 en categoryCode', async () => {
      await expect(
        fieldsOf(service.create(validInput({ categoryCode: 'XYZ' }), ADMIN)),
      ).resolves.toEqual({
        categoryCode: 'La categoría XYZ no existe',
      });
    });

    it('HU-02 CA-6: subcategoría que no pertenece a la categoría → 400 en subcategoryCode', async () => {
      await expect(
        fieldsOf(
          service.create(
            validInput({ categoryCode: 'BEB', subcategoryCode: 'LAC-LEC' }),
            ADMIN,
          ),
        ),
      ).resolves.toEqual({
        subcategoryCode:
          'La subcategoría LAC-LEC no pertenece a la categoría BEB',
      });
    });

    it('HU-02 CA-6: subcategoría inexistente → 400 en subcategoryCode', async () => {
      await expect(
        fieldsOf(
          service.create(validInput({ subcategoryCode: 'BEB-XXX' }), ADMIN),
        ),
      ).resolves.toEqual({
        subcategoryCode: 'La subcategoría BEB-XXX no existe',
      });
    });

    it('HU-02 CA-5: UPC que ya existe → 409 en upcCode', async () => {
      await service.create(validInput(), ADMIN);
      const attempt = service.create(
        validInput({ upcDescription: 'Otro' }),
        ADMIN,
      );
      await expect(attempt).rejects.toBeInstanceOf(ConflictException);
      await expect(
        fieldsOf(service.create(validInput(), ADMIN)),
      ).resolves.toEqual({
        upcCode: 'El UpcCode 795106933306 ya existe en el catálogo',
      });
    });

    it('HU-02 CA-5: una carrera que viola UNIQUE en la BD también responde 409', async () => {
      await service.create(validInput(), ADMIN);
      // La verificación previa no ve al otro producto (lo insertó otro admin al mismo tiempo).
      jest.spyOn(repo, 'findIdByUpc').mockResolvedValueOnce(null);
      await expect(service.create(validInput(), ADMIN)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('HU-02 CA-7 / D-15: addedBy y modifiedBy deben ser el usuario de la sesión', async () => {
      await expect(
        fieldsOf(
          service.create(
            validInput({ addedBy: 'otro', modifiedBy: 'otro' }),
            ADMIN,
          ),
        ),
      ).resolves.toEqual({
        addedBy:
          'addedBy debe ser el usuario de la sesión (admin@prueba.local)',
        modifiedBy:
          'modifiedBy debe ser el usuario de la sesión (admin@prueba.local)',
      });
    });

    it('D-15: updatedDate no puede ser anterior a dateAdded', async () => {
      await expect(
        fieldsOf(
          service.create(
            validInput({ updatedDate: '2026-11-26T10:00:00Z' }),
            ADMIN,
          ),
        ),
      ).resolves.toEqual({
        updatedDate: 'updatedDate no puede ser anterior a dateAdded',
      });
    });

    it('reporta todos los errores de una vez', async () => {
      const fields = await fieldsOf(
        service.create(
          validInput({ categoryCode: 'XYZ', modifiedBy: 'otro' }),
          ADMIN,
        ),
      );
      expect(Object.keys(fields).sort()).toEqual([
        'categoryCode',
        'modifiedBy',
      ]);
    });
  });

  describe('consultar', () => {
    it('HU-02 CA-1: lista todos los productos', async () => {
      await service.create(validInput(), ADMIN);
      await service.create(
        validInput({ upcCode: '778100434956', subcategoryCode: 'BEB-AGU' }),
        ADMIN,
      );
      await expect(service.findAll()).resolves.toHaveLength(2);
    });

    it('HU-02 CA-2: devuelve el detalle de un producto', async () => {
      const { id } = await service.create(validInput(), ADMIN);
      await expect(service.findOne(id)).resolves.toMatchObject({
        id,
        upcCode: '795106933306',
      });
    });

    it('HU-02 CA-3: id inexistente → 404 con mensaje claro', async () => {
      await expect(service.findOne(999)).rejects.toThrow(
        new NotFoundException('El producto 999 no existe'),
      );
    });
  });

  describe('editar', () => {
    const LATER = '2026-11-28T09:00:00Z';
    const manager2: AuthUser = {
      id: 3,
      username: 'otro.admin@prueba.local',
      role: 'admin',
    };

    it('reemplaza el producto conservando dateAdded y addedBy', async () => {
      const { id } = await service.create(validInput(), ADMIN);
      const updated = await service.replace(
        id,
        validInput({
          upcDescription: 'Nuevo',
          updatedDate: LATER,
          modifiedBy: manager2.username,
        }),
        manager2,
      );
      expect(updated).toMatchObject({
        upcDescription: 'Nuevo',
        dateAdded: NOW,
        addedBy: ADMIN.username,
        updatedDate: LATER,
        modifiedBy: manager2.username,
      });
    });

    it('D-15: no permite cambiar dateAdded ni addedBy', async () => {
      const { id } = await service.create(validInput(), ADMIN);
      await expect(
        fieldsOf(
          service.replace(
            id,
            validInput({
              dateAdded: '2026-01-01T00:00:00Z',
              addedBy: 'x',
              updatedDate: LATER,
            }),
            ADMIN,
          ),
        ),
      ).resolves.toEqual({
        dateAdded: 'dateAdded no se puede modificar',
        addedBy: 'addedBy no se puede modificar',
      });
    });

    it('HU-02 CA-5: no permite usar el UPC de otro producto, pero sí conservar el propio', async () => {
      const first = await service.create(validInput(), ADMIN);
      const second = await service.create(
        validInput({ upcCode: '778100434956' }),
        ADMIN,
      );
      await expect(
        service.replace(
          second.id,
          validInput({ upcCode: first.upcCode, updatedDate: LATER }),
          ADMIN,
        ),
      ).rejects.toBeInstanceOf(ConflictException);
      await expect(
        service.replace(first.id, validInput({ updatedDate: LATER }), ADMIN),
      ).resolves.toMatchObject({ id: first.id });
    });

    it('PATCH: actualiza solo los campos enviados', async () => {
      const { id } = await service.create(validInput(), ADMIN);
      const patched = await service.patch(
        id,
        {
          upcDescription: 'Solo cambia esto',
          updatedDate: LATER,
          modifiedBy: ADMIN.username,
        },
        ADMIN,
      );
      expect(patched).toMatchObject({
        upcDescription: 'Solo cambia esto',
        upcCode: '795106933306',
        categoryCode: 'BEB',
      });
    });

    it('PATCH: ignora los campos presentes pero undefined (los DTO de clase los definen así)', async () => {
      const { id } = await service.create(validInput(), ADMIN);
      const patched = await service.patch(
        id,
        {
          upcCode: undefined,
          categoryCode: undefined,
          upcDescription: 'Otra',
          updatedDate: LATER,
          modifiedBy: ADMIN.username,
        },
        ADMIN,
      );
      expect(patched).toMatchObject({
        upcCode: '795106933306',
        categoryCode: 'BEB',
        upcDescription: 'Otra',
      });
    });

    it('HU-02 CA-3: editar un id inexistente → 404', async () => {
      await expect(
        service.replace(999, validInput(), ADMIN),
      ).rejects.toBeInstanceOf(NotFoundException);
      await expect(
        service.patch(
          999,
          { updatedDate: NOW, modifiedBy: ADMIN.username },
          ADMIN,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('eliminar', () => {
    it('HU-02 CA-8: elimina el producto', async () => {
      const { id } = await service.create(validInput(), ADMIN);
      await service.remove(id);
      await expect(service.findAll()).resolves.toHaveLength(0);
    });

    it('HU-02 CA-3: eliminar un id inexistente → 404', async () => {
      await expect(service.remove(999)).rejects.toThrow(
        'El producto 999 no existe',
      );
    });
  });
});
