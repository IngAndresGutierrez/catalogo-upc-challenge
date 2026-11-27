import { expect, Locator, Page } from "@playwright/test";

/** Listado de productos (/products). */
export class ProductsPage {
  readonly table: Locator;
  readonly rows: Locator;
  readonly search: Locator;
  readonly newProduct: Locator;
  readonly pagination: Locator;

  constructor(private readonly page: Page) {
    this.table = page.getByRole("table");
    this.rows = this.table.getByRole("row").filter({ has: page.getByRole("cell") });
    this.search = page.getByLabel("Buscar productos");
    this.newProduct = page.getByRole("link", { name: "Nuevo producto" });
    this.pagination = page.getByRole("navigation", { name: "Paginación" });
  }

  /** La tabla pagina (MEJ-01): el total de productos está en "Mostrando X–Y de N". */
  async expectTotal(total: number) {
    await expect(this.pagination).toContainText(`de ${total}`);
  }

  /** Busca por texto (descripción o UPC) para encontrar una fila que puede estar en otra página. */
  async find(text: string): Promise<Locator> {
    await this.filter(text);
    return this.row(text);
  }

  async goto() {
    await this.page.goto("/products");
    await expect(this.table).toBeVisible();
  }

  row(name: string): Locator {
    return this.rows.filter({ hasText: name });
  }

  async filter(text: string) {
    await this.search.fill(text);
  }

  deleteButton(name: string): Locator {
    return this.page.getByRole("button", { name: `Eliminar ${name}`, exact: true });
  }

  editLink(name: string): Locator {
    return this.page.getByRole("link", { name: `Editar ${name}`, exact: true });
  }
}
