import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { initialsOf, UserMenu } from "./user-menu";

const signOut = jest.fn();
const replace = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
jest.mock("../session-provider", () => ({
  useSession: () => ({
    session: { token: "t", user: { id: 2, username: "manager@prueba.local", role: "manager" } },
    signOut,
  }),
}));

describe("UserMenu (MEJ-03)", () => {
  it("H-1: el botón de cuenta muestra las iniciales y el rol, y su nombre accesible incluye el correo", () => {
    render(<UserMenu />);
    const trigger = screen.getByRole("button", { name: "Cuenta de manager@prueba.local (Gerencia)" });
    expect(trigger).toHaveTextContent("MA");
    expect(trigger).toHaveTextContent("Gerencia");
  });

  it("H-1: al abrirlo muestra el correo, el rol y la opción de cerrar sesión", async () => {
    render(<UserMenu />);
    await userEvent.click(screen.getByRole("button", { name: /Cuenta de/ }));
    const menu = await screen.findByRole("menu");
    expect(menu).toHaveTextContent("manager@prueba.local");
    expect(menu).toHaveTextContent("Gerencia");
    expect(screen.getByRole("menuitem", { name: "Cerrar sesión" })).toBeInTheDocument();
  });

  it("H-2: cerrar sesión descarta la sesión y vuelve al login", async () => {
    render(<UserMenu />);
    await userEvent.click(screen.getByRole("button", { name: /Cuenta de/ }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Cerrar sesión" }));
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it.each([
    ["admin@prueba.local", "AD"],
    ["juan.perez@empresa.com", "JP"],
    ["m", "M"],
  ])("iniciales de %s → %s", (username, expected) => {
    expect(initialsOf(username)).toBe(expected);
  });
});
