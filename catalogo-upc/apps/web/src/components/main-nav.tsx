"use client";

import { FileSpreadsheetIcon, PackageIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/products", label: "Productos", icon: PackageIcon },
  { href: "/load-report", label: "Carga inicial", icon: FileSpreadsheetIcon },
];

/** Navegación principal: la sección actual lleva una línea del color primario y aria-current. */
export function MainNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Principal" className="flex h-full items-stretch gap-1 sm:gap-2">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 border-b-2 border-transparent px-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground sm:px-3",
              active && "border-primary text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
