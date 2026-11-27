import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ImportReportRow } from "../types";
import { ImportRowsTable } from "./import-rows-table";

const rows: ImportReportRow[] = [
  ...Array.from({ length: 12 }, (_, i) => ({
    lineNumber: i + 2,
    sourceId: String(i + 1),
    status: "LOADED" as const,
    reasons: [],
    rawLine: `${i + 1},Producto ${i + 1},...`,
    product: { id: i + 1, upcCode: `90000000000${i % 10}` },
  })),
  {
    lineNumber: 45,
    sourceId: "105",
    status: "NORMALIZED",
    reasons: ['UpcCode "32871O122691" corregido a "328710122691" (letra O por cero, dígito verificador válido)'],
    rawLine: "105,Detergente Líquido 3L,32871O122691,LIM,LIM-DET,...",
    product: { id: 99, upcCode: "328710122691" },
  },
  {
    lineNumber: 39,
    sourceId: "104",
    status: "REJECTED",
    reasons: ['UpcCode "4.24E+11" está en notación científica: se perdieron dígitos y no se puede recuperar'],
    rawLine: "104,Queso Crema 200g,4.24E+11,LAC,LAC-QUE,...",
    product: null,
  },
];

const bodyRows = () => within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row");

describe("ImportRowsTable (MEJ-02)", () => {
  it("R-4: muestra las filas paginadas con línea, estado, motivos y texto original", () => {
    render(<ImportRowsTable rows={rows} />);
    expect(bodyRows()).toHaveLength(10);
    expect(screen.getByRole("navigation", { name: "Paginación" })).toHaveTextContent("de 14");
    expect(screen.getByRole("radio", { name: /Todas/ })).toHaveAttribute("aria-checked", "true");
  });

  it("R-5: el filtro por estado muestra solo las filas de ese estado, con su motivo y su línea original", async () => {
    render(<ImportRowsTable rows={rows} />);
    await userEvent.click(screen.getByRole("radio", { name: "Rechazadas (1)" }));

    expect(bodyRows()).toHaveLength(1);
    const rejected = bodyRows()[0];
    expect(rejected).toHaveTextContent("39");
    expect(rejected).toHaveTextContent("Rechazada");
    expect(rejected).toHaveTextContent("notación científica");
    expect(rejected).toHaveTextContent("4.24E+11");
    expect(within(rejected).queryByRole("link")).not.toBeInTheDocument();
  });

  it("R-6: una fila normalizada enlaza a su producto", async () => {
    render(<ImportRowsTable rows={rows} />);
    await userEvent.click(screen.getByRole("radio", { name: "Normalizadas (1)" }));

    const link = within(bodyRows()[0]).getByRole("link", { name: "Ver producto 328710122691" });
    expect(link).toHaveAttribute("href", "/products/99");
  });

  it("el filtro vuelve a la página 1", async () => {
    render(<ImportRowsTable rows={rows} />);
    await userEvent.click(screen.getByRole("button", { name: "Página siguiente" }));
    await userEvent.click(screen.getByRole("radio", { name: "Cargadas (12)" }));
    expect(screen.getByRole("navigation", { name: "Paginación" })).toHaveTextContent("Mostrando 1–10 de 12");
  });
});
