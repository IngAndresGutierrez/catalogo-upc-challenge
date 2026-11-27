import { Injectable, NotFoundException } from '@nestjs/common';
import { CategoriesRepository } from './categories.repository';

export interface CategoryResponse {
  code: string;
}

export interface SubcategoryResponse {
  code: string;
  categoryCode: string;
}

/** Consulta de solo lectura para los formularios (el CRUD de categorías está fuera del alcance). */
@Injectable()
export class CategoriesService {
  constructor(private readonly repository: CategoriesRepository) {}

  findAll(): Promise<CategoryResponse[]> {
    return this.repository.findAll();
  }

  async findSubcategories(rawCode: string): Promise<SubcategoryResponse[]> {
    const code = rawCode.trim().toUpperCase();
    const category = await this.repository.findWithSubcategories(code);
    if (!category)
      throw new NotFoundException(`La categoría ${code} no existe`);
    return category.subcategories.map((s) => ({
      code: s.code,
      categoryCode: category.code,
    }));
  }
}
