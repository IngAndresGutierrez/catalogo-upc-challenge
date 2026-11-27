import { render, screen } from "@testing-library/react";
import type { UserRole } from "../types";
import { Can } from "./can";

let role: UserRole | null = "admin";
jest.mock("../session-provider", () => ({
  useSession: () => ({
    session: role ? { token: "t", user: { id: 1, username: "u", role } } : null,
  }),
}));

describe("Can (HU-04 CA-3)", () => {
  it("muestra las acciones al rol permitido", () => {
    role = "admin";
    render(<Can role="admin"><button>Nuevo producto</button></Can>);
    expect(screen.getByRole("button", { name: "Nuevo producto" })).toBeInTheDocument();
  });

  it("las oculta al manager", () => {
    role = "manager";
    render(<Can role="admin"><button>Nuevo producto</button></Can>);
    expect(screen.queryByRole("button", { name: "Nuevo producto" })).not.toBeInTheDocument();
  });

  it("muestra el fallback cuando el rol no está permitido", () => {
    role = "manager";
    render(
      <Can role="admin" fallback={<p>Sin permiso</p>}>
        <button>Editar</button>
      </Can>,
    );
    expect(screen.getByText("Sin permiso")).toBeInTheDocument();
  });

  it("sin sesión no muestra nada", () => {
    role = null;
    render(<Can role="admin"><button>Eliminar</button></Can>);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
