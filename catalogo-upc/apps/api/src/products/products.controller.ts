import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { ParseIdPipe } from '../common/validation/parse-id.pipe';
import { CreateProductDto } from './dto/create-product.dto';
import { PatchProductDto } from './dto/patch-product.dto';
import { ProductResponse } from './product-response';
import { ProductsService } from './products.service';

/** Lecturas: admin y manager. Escrituras: solo admin (HU-04), con el token en el body (D-09). */
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  findAll(): Promise<ProductResponse[]> {
    return this.products.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIdPipe) id: number): Promise<ProductResponse> {
    return this.products.findOne(id);
  }

  @Post()
  @Roles('admin')
  create(
    @Body() dto: CreateProductDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ProductResponse> {
    return this.products.create(dto, user);
  }

  @Put(':id')
  @Roles('admin')
  replace(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: CreateProductDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ProductResponse> {
    return this.products.replace(id, dto, user);
  }

  @Patch(':id')
  @Roles('admin')
  patch(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: PatchProductDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ProductResponse> {
    return this.products.patch(id, dto, user);
  }

  /** Contrato del PDF: eliminar desde un enlace de la tabla. Es un GET, así que el token va en Bearer (D-14). */
  @Get(':id/delete')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeViaLink(@Param('id', ParseIdPipe) id: number): Promise<void> {
    return this.products.remove(id);
  }

  /** Variante REST que usa el Front (token en el body, D-14). */
  @Delete(':id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIdPipe) id: number): Promise<void> {
    return this.products.remove(id);
  }
}
