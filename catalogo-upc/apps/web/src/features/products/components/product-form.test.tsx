import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiError } from "@/lib/http-client";
import { ProductForm } from "./product-form";
import type { ProductFormValues } from "../schemas";

jest.mock("@/features/categories/api", () => ({
  useCategories: () => ({ data: [{ code: "BEB" }, { code: "LAC" }], isPending: false }),
  useSubcategories: (categoryCode?: string) => ({
    data: categoryCode
      ? { BEB: ["BEB-JUG", "BEB-AGU"], LAC: ["LAC-LEC"] }[categoryCode]?.map((code) => ({
          code,
          categoryCode,
        }))
      : undefined,
    isPending: false,
  }),
}));

const AUDIT = {
  dateAdded: "2026-11-27T10:00:00Z",
  updatedDate: "2026-11-27T10:00:00Z",
  addedBy: "admin@prueba.local",
  modifiedBy: "admin@prueba.local",
};

const empty: ProductFormValues = {
  upcCode: "",
  upcDescription: "",
  categoryCode: "",
  subcategoryCode: "",
  ...AUDIT,
};

function setup(overrides: Partial<React.ComponentProps<typeof ProductForm>> = {}) {
  const props = {
    defaultValues: empty,
    submitLabel: "Crear producto",
    onSubmit: jest.fn().mockResolvedValue(undefined),
    isUpcTaken: jest.fn().mockResolvedValue(false),
    ...overrides,
  };
  render(<ProductForm {...props} />);
  return { onSubmit: props.onSubmit, isUpcTaken: props.isUpcTaken };
}

/** Los Select de Radix se abren con el teclado en jsdom. */
async function choose(label: string, option: string) {
  await userEvent.click(screen.getByRole("combobox", { name: label }));
  await userEvent.click(await screen.findByRole("option", { name: option }));
}

describe("ProductForm", () => {
  it("HU-02 CA-4: sin upcCode, categoría ni subcategoría no se envía e indica cada campo", async () => {
    const { onSubmit } = setup();
    await userEvent.click(screen.getByRole("button", { name: "Crear producto" }));

    expect(await screen.findByText("Ingresa el UpcCode")).toBeInTheDocument();
    expect(screen.getByText("Selecciona una categoría")).toBeInTheDocument();
    expect(screen.getByText("Selecciona una subcategoría")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("HU-02 CA-4: el UpcCode debe tener 12 dígitos", async () => {
    setup();
    await userEvent.type(screen.getByLabelText("UpcCode"), "12345");
    await userEvent.click(screen.getByRole("button", { name: "Crear producto" }));
    expect(await screen.findByText("El UpcCode debe tener 12 dígitos")).toBeInTheDocument();
  });

  it("HU-02 CA-6: las subcategorías dependen de la categoría elegida", async () => {
    setup();
    expect(screen.getByRole("combobox", { name: "Subcategoría" })).toBeDisabled();

    await choose("Categoría", "LAC");
    await userEvent.click(screen.getByRole("combobox", { name: "Subcategoría" }));
    const listbox = await screen.findByRole("listbox");
    expect(within(listbox).getAllByRole("option").map((o) => o.textContent)).toEqual(["LAC-LEC"]);
  });

  it("HU-02 CA-7: envía los valores del formulario, incluida la auditoría visible", async () => {
    const { onSubmit } = setup();
    expect(screen.getByLabelText("Fecha de alta")).toHaveValue(AUDIT.dateAdded);
    expect(screen.getByLabelText("Agregado por")).toHaveValue(AUDIT.addedBy);

    await userEvent.type(screen.getByLabelText("UpcCode"), "900000000001");
    await userEvent.type(screen.getByLabelText("Descripción"), "Jugo de mango 1L");
    await choose("Categoría", "BEB");
    await choose("Subcategoría", "BEB-JUG");
    await userEvent.click(screen.getByRole("button", { name: "Crear producto" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        upcCode: "900000000001",
        upcDescription: "Jugo de mango 1L",
        categoryCode: "BEB",
        subcategoryCode: "BEB-JUG",
        ...AUDIT,
      }),
    );
  });

  it("HU-02 CA-5: si el UPC ya existe en el listado no se envía y se informa", async () => {
    const { onSubmit, isUpcTaken } = setup({ isUpcTaken: jest.fn().mockResolvedValue(true) });
    await userEvent.type(screen.getByLabelText("UpcCode"), "795106933306");
    await choose("Categoría", "BEB");
    await choose("Subcategoría", "BEB-JUG");
    await userEvent.click(screen.getByRole("button", { name: "Crear producto" }));

    expect(
      await screen.findByText("El UpcCode 795106933306 ya existe en el catálogo"),
    ).toBeInTheDocument();
    expect(isUpcTaken).toHaveBeenCalledWith("795106933306");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("los errores por campo de la API se muestran en el campo correspondiente", async () => {
    const onSubmit = jest
      .fn()
      .mockRejectedValue(
        new ApiError("conflicto", 409, { upcCode: "El UpcCode 900000000001 ya existe en el catálogo" }),
      );
    setup({ onSubmit });
    await userEvent.type(screen.getByLabelText("UpcCode"), "900000000001");
    await choose("Categoría", "BEB");
    await choose("Subcategoría", "BEB-JUG");
    await userEvent.click(screen.getByRole("button", { name: "Crear producto" }));

    expect(
      await screen.findByText("El UpcCode 900000000001 ya existe en el catálogo"),
    ).toBeInTheDocument();
  });

  it("un error sin campo se muestra como alerta", async () => {
    setup({ onSubmit: jest.fn().mockRejectedValue(new ApiError("Connection terminated", 500)) });
    await userEvent.type(screen.getByLabelText("UpcCode"), "900000000001");
    await choose("Categoría", "BEB");
    await choose("Subcategoría", "BEB-JUG");
    await userEvent.click(screen.getByRole("button", { name: "Crear producto" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Connection terminated");
  });

  describe("HU-E3: selección dependiente Categoría → SubCategoría", () => {
    const subcategoryCombo = () => screen.getByRole("combobox", { name: "Subcategoría" });

    it("CA-1: al cambiar la categoría se recargan las subcategorías", async () => {
      setup();
      await choose("Categoría", "BEB");
      await userEvent.click(subcategoryCombo());
      expect((await screen.findAllByRole("option")).map((o) => o.textContent)).toEqual([
        "BEB-JUG",
        "BEB-AGU",
      ]);
      await userEvent.keyboard("{Escape}");

      await choose("Categoría", "LAC");
      await userEvent.click(subcategoryCombo());
      expect((await screen.findAllByRole("option")).map((o) => o.textContent)).toEqual(["LAC-LEC"]);
    });

    it("CA-2: al cambiar la categoría se limpia la subcategoría elegida (alta)", async () => {
      const { onSubmit } = setup();
      await userEvent.type(screen.getByLabelText("UpcCode"), "900000000001");
      await choose("Categoría", "BEB");
      await choose("Subcategoría", "BEB-JUG");
      expect(subcategoryCombo()).toHaveTextContent("BEB-JUG");

      await choose("Categoría", "LAC");
      expect(subcategoryCombo()).toHaveTextContent("Elige una subcategoría");

      await userEvent.click(screen.getByRole("button", { name: "Crear producto" }));
      expect(await screen.findByText("Selecciona una subcategoría")).toBeInTheDocument();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("CA-2: también se limpia al editar un producto ya clasificado", async () => {
      const { onSubmit } = setup({
        defaultValues: { ...empty, upcCode: "795106933306", categoryCode: "BEB", subcategoryCode: "BEB-JUG" },
        submitLabel: "Guardar cambios",
      });
      expect(subcategoryCombo()).toHaveTextContent("BEB-JUG");

      await choose("Categoría", "LAC");
      expect(subcategoryCombo()).toHaveTextContent("Elige una subcategoría");

      await choose("Subcategoría", "LAC-LEC");
      await userEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
      await waitFor(() =>
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({ categoryCode: "LAC", subcategoryCode: "LAC-LEC" }),
        ),
      );
    });
  });
});
