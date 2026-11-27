import { Controller, Get, Param } from '@nestjs/common';
import {
  CategoriesService,
  CategoryResponse,
  SubcategoryResponse,
} from './categories.service';

/** GET protegidos por token (admin y manager). */
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  findAll(): Promise<CategoryResponse[]> {
    return this.categories.findAll();
  }

  @Get(':categoryCode/subcategories')
  findSubcategories(
    @Param('categoryCode') code: string,
  ): Promise<SubcategoryResponse[]> {
    return this.categories.findSubcategories(code);
  }
}
