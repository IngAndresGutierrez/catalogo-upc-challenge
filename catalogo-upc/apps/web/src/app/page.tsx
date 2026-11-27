import { redirect } from "next/navigation";

/** La portada es el catálogo; el gate lleva al login si no hay sesión. */
export default function Home() {
  redirect("/products");
}
