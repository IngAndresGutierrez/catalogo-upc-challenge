import {
  ArgumentsHost,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiErrorBody } from './api-error';
import { HttpExceptionFilter } from './http-exception.filter';
import { validationExceptionFactory } from './validation-exception.factory';
import { ValidationError } from 'class-validator';

function run(filter: HttpExceptionFilter, exception: unknown) {
  const json = jest.fn();
  const status = jest.fn<{ json: jest.Mock }, [number]>(() => ({ json }));
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ url: '/products?x=1' }),
    }),
  } as unknown as ArgumentsHost;
  filter.catch(exception, host);
  const body = json.mock.calls[0][0] as ApiErrorBody;
  return { status: status.mock.calls[0][0], body };
}

describe('HttpExceptionFilter (D-11)', () => {
  const filter = new HttpExceptionFilter(false);

  it.each([
    [new UnauthorizedException('El usuario x no existe'), 401, 'Unauthorized'],
    [new ForbiddenException('Sin permiso'), 403, 'Forbidden'],
    [new NotFoundException('No existe'), 404, 'Not Found'],
  ])(
    'formatea %p con statusCode, error, message, path y timestamp',
    (ex, code, error) => {
      const { status, body } = run(filter, ex);
      expect(status).toBe(code);
      expect(body).toEqual({
        statusCode: code,
        error,
        message: ex.message,
        path: '/products',
        timestamp: expect.stringMatching(
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/,
        ),
      });
    },
  );

  it('los errores de validación incluyen fields por campo', () => {
    const errors = [
      Object.assign(new ValidationError(), {
        property: 'upcCode',
        constraints: { isNotEmpty: 'upcCode es obligatorio' },
      }),
      Object.assign(new ValidationError(), {
        property: 'categoryCode',
        constraints: { isNotEmpty: 'categoryCode es obligatorio' },
      }),
    ];
    const { status, body } = run(filter, validationExceptionFactory(errors));
    expect(status).toBe(400);
    expect(body.message).toBe(
      'upcCode es obligatorio. categoryCode es obligatorio',
    );
    expect(body.fields).toEqual({
      upcCode: 'upcCode es obligatorio',
      categoryCode: 'categoryCode es obligatorio',
    });
  });

  it('si falta el campo, el mensaje de obligatorio gana al de formato', () => {
    const error = Object.assign(new ValidationError(), {
      property: 'upcCode',
      constraints: {
        matches: 'upcCode debe tener exactamente 12 dígitos',
        isNotEmpty: 'upcCode es obligatorio',
      },
    });
    const { body } = run(filter, validationExceptionFactory([error]));
    expect(body.fields).toEqual({ upcCode: 'upcCode es obligatorio' });
  });

  it('un BadRequest simple no trae fields', () => {
    const { body } = run(filter, new BadRequestException('mal'));
    expect(body.fields).toBeUndefined();
  });

  it('un error inesperado responde 500 sin detalle si EXPOSE_ERROR_DETAILS=false', () => {
    const { status, body } = run(filter, new Error('connection refused'));
    expect(status).toBe(500);
    expect(body.message).toBe('Error interno del servidor');
    expect(body.detail).toBeUndefined();
  });

  it('un error inesperado incluye el detalle técnico si EXPOSE_ERROR_DETAILS=true (HU-02 CA-10)', () => {
    const error = Object.assign(new Error('connection refused'), {
      code: 'ECONNREFUSED',
    });
    const { body } = run(new HttpExceptionFilter(true), error);
    expect(body.message).toBe('connection refused');
    expect(body.detail).toEqual({
      name: 'Error',
      code: 'ECONNREFUSED',
      message: 'connection refused',
      stack: expect.stringContaining('Error: connection refused'),
    });
  });
});
