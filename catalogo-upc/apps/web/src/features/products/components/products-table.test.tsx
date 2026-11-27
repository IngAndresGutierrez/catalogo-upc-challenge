import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Product } from "../types";
import { ProductsTable } from "./products-table";

jest.mock("@/features/auth/session-provider", () => ({
  useSession: () => ({ session: { token: "t", user: { id: 1, username: "admin", role: "admin" } } }),
}));

/** 25 productos: "Producto 01".."Producto 25", categorías alternadas BEB / LAC. */
const products: Product[] = Array.from({ length: 25 }, (_, i) => {
  const n = String(i + 1).padStart(2, "0");
  const category = i % 2 === 0 ? "BEB" : "LAC";
  return {
    id: i + 1,
    upcCode: `9000000000${n}`,
    upcDescription: `Producto ${n}`,
    categoryCode: category,
    subcategoryCode: `${category}-X`,
    dateAdded: `2026-01-${n}T10:00:00Z`,
    updatedDate: `2026-02-${n}T10:00:00Z`,
    addedBy: "admin",
    modifiedBy: "admin",
  };
});

function setup(data = products) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProductsTable products={data} />
    </QueryClientProvider>,
  );
}

const bodyRows = () => within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row");
const firstCell = () => within(bodyRows()[0]).getAllByRole("cell")[0].textContent;
const nav = () => screen.getByRole("navigation", { name: "Paginación" });

describe("ProductsTable · tabla de datos (MEJ-01)", () => {
  it("M-1: muestra 10 filas por página e indica el rango y el total", () => {
    setup();
    expect(bodyRows()).toHaveLength(10);
    expect(nav()).toHaveTextContent("Mostrando 1–10 de 25");
    expect(nav()).toHaveTextContent("Página 1 de 3");
  });

  it("M-2: navega entre páginas y deshabilita los botones en los extremos", async () => {
    setup();
    expect(screen.getByRole("button", { name: "Primera página" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(firstCell()).toBe("Producto 11");
    expect(nav()).toHaveTextContent("Mostrando 11–20 de 25");

    await userEvent.click(screen.getByRole("button", { name: "Última página" }));
    expect(bodyRows()).toHaveLength(5);
    expect(nav()).toHaveTextContent("Mostrando 21–25 de 25");
    expect(screen.getByRole("button", { name: "Página siguiente" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Última página" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Primera página" }));
    expect(firstCell()).toBe("Producto 01");
  });

  it("M-3: permite elegir cuántas filas ver por página", async () => {
    setup();
    await userEvent.click(screen.getByRole("combobox", { name: "Filas por página" }));
    await userEvent.click(await screen.findByRole("option", { name: "20" }));
    expect(bodyRows()).toHaveLength(20);
    expect(nav()).toHaveTextContent("Página 1 de 2");
  });

  it("M-4: ordena por columna al hacer clic (ascendente y descendente)", async () => {
    setup();
    const header = screen.getByRole("columnheader", { name: "Descripción" });
    expect(header).toHaveAttribute("aria-sort", "none");

    await userEvent.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "ascending");
    expect(firstCell()).toBe("Producto 01");

    await userEvent.click(within(header).getByRole("button"));
    expect(header).toHaveAttribute("aria-sort", "descending");
    expect(firstCell()).toBe("Producto 25");
  });

  it("M-5: la búsqueda actúa sobre todo el catálogo y vuelve a la página 1", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Última página" }));
    await userEvent.type(screen.getByLabelText("Buscar productos"), "900000000023");

    expect(bodyRows()).toHaveLength(1);
    expect(firstCell()).toBe("Producto 23");
    expect(nav()).toHaveTextContent("Mostrando 1–1 de 1");
  });

  it("M-5: filtra por categoría", async () => {
    setup();
    await userEvent.click(screen.getByRole("combobox", { name: "Filtrar por categoría" }));
    await userEvent.click(await screen.findByRole("option", { name: "LAC" }));

    expect(nav()).toHaveTextContent("Mostrando 1–10 de 12");
    for (const row of bodyRows()) expect(row).toHaveTextContent("LAC");

    await userEvent.click(screen.getByRole("combobox", { name: "Filtrar por categoría" }));
    await userEvent.click(await screen.findByRole("option", { name: "Todas las categorías" }));
    expect(nav()).toHaveTextContent("de 25");
  });

  it("sin coincidencias muestra un mensaje claro", async () => {
    setup();
    await userEvent.type(screen.getByLabelText("Buscar productos"), "no-existe");
    expect(screen.getByText("Ningún producto coincide con la búsqueda")).toBeInTheDocument();
  });
});
