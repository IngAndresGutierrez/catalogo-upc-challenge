import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { validationExceptionFactory } from '../../common/http/validation-exception.factory';
import { CreateProductDto } from './create-product.dto';

const valid = {
  upcCode: '795106933306',
  upcDescription: 'Jugo de Naranja 1L',
  categoryCode: 'BEB',
  subcategoryCode: 'BEB-JUG',
  dateAdded: '2026-11-27T10:00:00Z',
  updatedDate: '2026-11-27T10:00:00Z',
  addedBy: 'admin@prueba.local',
  modifiedBy: 'admin@prueba.local',
};

/** Mismo camino que el ValidationPipe global: instancia, valida y arma los `fields` del 400. */
async function fieldErrors(
  body: Record<string, unknown>,
): Promise<Record<string, string>> {
  const errors = await validate(plainToInstance(CreateProductDto, body), {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  if (errors.length === 0) return {};
  const response = validationExceptionFactory(errors).getResponse() as {
    fields: Record<string, string>;
  };
  return response.fields;
}

describe('CreateProductDto · campos obligatorios (HU-E1, HU-02 CA-4)', () => {
  it('un producto completo es válido', async () => {
    await expect(fieldErrors(valid)).resolves.toEqual({});
  });

  it.each(['upcCode', 'categoryCode', 'subcategoryCode'])(
    '%s es obligatorio (ausente)',
    async (field) => {
      const { [field]: _omitted, ...body } = valid as Record<string, string>;
      await expect(fieldErrors(body)).resolves.toEqual({
        [field]: `${field} es obligatorio`,
      });
    },
  );

  it.each(['upcCode', 'categoryCode', 'subcategoryCode'])(
    '%s es obligatorio (vacío)',
    async (field) => {
      await expect(fieldErrors({ ...valid, [field]: '' })).resolves.toEqual({
        [field]: `${field} es obligatorio`,
      });
    },
  );

  it('indica los tres campos a la vez', async () => {
    const fields = await fieldErrors({
      ...valid,
      upcCode: '',
      categoryCode: '',
      subcategoryCode: '',
    });
    expect(Object.keys(fields).sort()).toEqual([
      'categoryCode',
      'subcategoryCode',
      'upcCode',
    ]);
  });

  it('upcDescription es opcional', async () => {
    const { upcDescription: _omitted, ...body } = valid;
    await expect(fieldErrors(body)).resolves.toEqual({});
  });

  it.each(['12345', '7951069333061', '79510693330A', 795106933306])(
    'upcCode debe ser texto de exactamente 12 dígitos: %p',
    async (upcCode) => {
      const fields = await fieldErrors({ ...valid, upcCode });
      expect(fields.upcCode).toBeDefined();
    },
  );

  it('rechaza campos que no forman parte del producto', async () => {
    await expect(fieldErrors({ ...valid, precio: 10 })).resolves.toHaveProperty(
      'precio',
    );
  });
});
