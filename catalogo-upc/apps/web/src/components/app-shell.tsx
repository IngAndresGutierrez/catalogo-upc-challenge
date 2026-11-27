import Link from "next/link";
import { UserMenu } from "@/features/auth/components/user-menu";
import { MainNav } from "./main-nav";
import { UpcBarcode } from "./upc/upc-barcode";

/** Marco de las pantallas autenticadas: encabezado fijo con marca, navegación y cuenta (MEJ-03). */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/90">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-stretch justify-between gap-2 px-4 sm:gap-4 sm:px-6">
          <div className="flex items-stretch gap-3 sm:gap-8">
            <Link href="/products" className="flex items-center gap-3 font-semibold">
              <UpcBarcode code="795106933306" className="h-6 w-10 text-ink" aria-hidden />
              <span className="sr-only sm:not-sr-only">Catálogo UPC</span>
            </Link>
            <MainNav />
          </div>
          <div className="flex items-center">
            <UserMenu />
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
