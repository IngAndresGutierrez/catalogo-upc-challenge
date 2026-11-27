import type { Metadata } from "next";
import { LoginScreen } from "@/features/auth/components/login-screen";

/** El login no depende de la sesión: su navegación debe ser instantánea. */
export const instant = true;

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return <LoginScreen />;
}
