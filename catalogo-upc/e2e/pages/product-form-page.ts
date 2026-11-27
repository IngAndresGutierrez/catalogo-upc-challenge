import { Locator, Page } from "@playwright/test";

/** Formulario de producto (crear y editar). */
export class ProductFormPage {
  readonly upcCode: Locator;
  readonly description: Locator;
  readonly category: Locator;
  readonly subcategory: Locator;

  constructor(private readonly page: Page) {
    this.upcCode = page.getByLabel("UpcCode");
    this.description = page.getByLabel("Descripción");
    // exact: "Categoría" también coincidiría con "Subcategoría".
    this.category = page.getByRole("combobox", { name: "Categoría", exact: true });
    this.subcategory = page.getByRole("combobox", { name: "Subcategoría", exact: true });
  }

  audit(label: "Fecha de alta" | "Agregado por" | "Fecha de modificación" | "Modificado por") {
    return this.page.getByLabel(label, { exact: true });
  }

  async chooseCategory(code: string) {
    await this.category.click();
    await this.page.getByRole("option", { name: code, exact: true }).click();
  }

  async chooseSubcategory(code: string) {
    await this.subcategory.click();
    await this.page.getByRole("option", { name: code, exact: true }).click();
  }

  async subcategoryOptions(): Promise<string[]> {
    await this.subcategory.click();
    const options = await this.page.getByRole("option").allTextContents();
    await this.page.keyboard.press("Escape");
    return options;
  }

  submit(label: "Crear producto" | "Guardar cambios") {
    return this.page.getByRole("button", { name: label }).click();
  }

  fieldError(text: string): Locator {
    return this.page.getByText(text, { exact: true });
  }
}
