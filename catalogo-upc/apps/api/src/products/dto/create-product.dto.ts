import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { IsIsoUtc } from '../../common/validation/is-iso-utc.decorator';
import { UPC_PATTERN } from '../../common/upc/upc';
import { ProductInput } from '../products.service';

/**
 * Body de POST y PUT. upcCode, categoryCode y subcategoryCode son obligatorios (PDF §6, HU-02 CA-4).
 * La auditoría la envía el Front (HU-02 CA-7) y el servicio la valida contra el token (D-15).
 * El campo `token` lo retira el JwtAuthGuard antes de esta validación (D-09).
 */
export class CreateProductDto implements ProductInput {
  @IsNotEmpty({ message: 'upcCode es obligatorio' })
  @IsString({ message: 'upcCode debe ser texto' })
  @Matches(UPC_PATTERN, {
    message: 'upcCode debe tener exactamente 12 dígitos',
  })
  upcCode!: string;

  @IsOptional()
  @IsString({ message: 'upcDescription debe ser texto' })
  @MaxLength(200, {
    message: 'upcDescription admite como máximo 200 caracteres',
  })
  upcDescription?: string | null;

  @IsNotEmpty({ message: 'categoryCode es obligatorio' })
  @IsString({ message: 'categoryCode debe ser texto' })
  categoryCode!: string;

  @IsNotEmpty({ message: 'subcategoryCode es obligatorio' })
  @IsString({ message: 'subcategoryCode debe ser texto' })
  subcategoryCode!: string;

  @IsNotEmpty({ message: 'dateAdded es obligatorio' })
  @IsIsoUtc()
  dateAdded!: string;

  @IsNotEmpty({ message: 'updatedDate es obligatorio' })
  @IsIsoUtc()
  updatedDate!: string;

  @IsNotEmpty({ message: 'addedBy es obligatorio' })
  @IsString({ message: 'addedBy debe ser texto' })
  addedBy!: string;

  @IsNotEmpty({ message: 'modifiedBy es obligatorio' })
  @IsString({ message: 'modifiedBy debe ser texto' })
  modifiedBy!: string;
}
