import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/** Ids de ruta: enteros positivos; cualquier otra cosa es 400 con un mensaje claro. */
@Injectable()
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = Number(value);
    if (
      !/^\d+$/.test(value) ||
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      id > 2_147_483_647
    ) {
      throw new BadRequestException('El id debe ser un número entero positivo');
    }
    return id;
  }
}
