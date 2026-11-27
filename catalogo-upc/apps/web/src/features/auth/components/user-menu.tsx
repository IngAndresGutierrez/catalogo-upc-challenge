"use client";

import { ChevronDownIcon, LogOutIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSession } from "../session-provider";

export const ROLE_LABEL = { admin: "Administrador", manager: "Gerencia" } as const;

/** Iniciales a partir de la parte local del correo: "juan.perez@x" → "JP", "admin@x" → "AD". */
export function initialsOf(username: string): string {
  const local = username.split("@")[0] ?? username;
  const parts = local.split(/[._-]+/).filter(Boolean);
  const initials = parts.length > 1 ? parts[0][0] + parts[1][0] : local.slice(0, 2);
  return initials.toUpperCase();
}

/** Cuenta del usuario: iniciales y rol; el menú muestra el correo y el cierre de sesión (HU-03 CA-6, MEJ-03). */
export function UserMenu() {
  const { session, signOut } = useSession();
  const router = useRouter();
  if (!session) return null;

  const { username, role } = session.user;
  const roleLabel = ROLE_LABEL[role];

  function handleSignOut() {
    signOut();
    router.replace("/login");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-10 gap-2 px-2" aria-label={`Cuenta de ${username} (${roleLabel})`}>
          <Avatar className="size-7">
            <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
              {initialsOf(username)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden text-sm font-medium sm:inline">{roleLabel}</span>
          <ChevronDownIcon data-icon="inline-end" className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex flex-col gap-1.5">
          <span className="truncate font-medium">{username}</span>
          <Badge variant="secondary">{roleLabel}</Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={handleSignOut}>
            <LogOutIcon />
            Cerrar sesión
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
