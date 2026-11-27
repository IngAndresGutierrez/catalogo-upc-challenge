import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiError } from "@/lib/http-client";
import { LoginForm } from "./login-form";

describe("LoginForm", () => {
  it("no envía si faltan usuario o contraseña e indica qué falta", async () => {
    const onSubmit = jest.fn();
    render(<LoginForm onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(await screen.findByText("Ingresa tu usuario")).toBeInTheDocument();
    expect(screen.getByText("Ingresa tu contraseña")).toBeInTheDocument();
    expect(screen.getByLabelText("Usuario")).toHaveAttribute("aria-invalid", "true");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("envía las credenciales escritas", async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    render(<LoginForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText("Usuario"), "admin@prueba.local");
    await userEvent.type(screen.getByLabelText("Contraseña"), "Admin123!");
    await userEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(onSubmit).toHaveBeenCalledWith({
      username: "admin@prueba.local",
      password: "Admin123!",
    });
  });

  it("HU-03 CA-2: muestra el mensaje de la API para saber qué corregir", async () => {
    const onSubmit = jest.fn().mockRejectedValue(new ApiError("La contraseña es incorrecta", 401));
    render(<LoginForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText("Usuario"), "admin@prueba.local");
    await userEvent.type(screen.getByLabelText("Contraseña"), "mala");
    await userEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("La contraseña es incorrecta");
  });
});
