import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { IsIsoUtc } from '../../common/validation/is-iso-utc.decorator';
import { UPC_PATTERN } from '../../common/upc/upc';
import { ProductPatch } from '../products.service';

/** Body de PATCH: los campos enviados se validan igual; la auditoría de la modificación es obligatoria (D-17). */
export class PatchProductDto implements ProductPatch {
  @IsOptional()
  @IsNotEmpty({ message: 'upcCode no puede quedar vacío' })
  @IsString({ message: 'upcCode debe ser texto' })
  @Matches(UPC_PATTERN, {
    message: 'upcCode debe tener exactamente 12 dígitos',
  })
  upcCode?: string;

  @IsOptional()
  @IsString({ message: 'upcDescription debe ser texto' })
  @MaxLength(200, {
    message: 'upcDescription admite como máximo 200 caracteres',
  })
  upcDescription?: string | null;

  @IsOptional()
  @IsNotEmpty({ message: 'categoryCode no puede quedar vacío' })
  @IsString({ message: 'categoryCode debe ser texto' })
  categoryCode?: string;

  @IsOptional()
  @IsNotEmpty({ message: 'subcategoryCode no puede quedar vacío' })
  @IsString({ message: 'subcategoryCode debe ser texto' })
  subcategoryCode?: string;

  @IsOptional()
  @IsIsoUtc()
  dateAdded?: string;

  @IsNotEmpty({ message: 'updatedDate es obligatorio' })
  @IsIsoUtc()
  updatedDate!: string;

  @IsOptional()
  @IsString({ message: 'addedBy debe ser texto' })
  addedBy?: string;

  @IsNotEmpty({ message: 'modifiedBy es obligatorio' })
  @IsString({ message: 'modifiedBy debe ser texto' })
  modifiedBy!: string;
}
