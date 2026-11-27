"use client";

import { LogOutIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSession } from "../session-provider";

const ROLE_LABEL = { admin: "Administrador", manager: "Gerencia" } as const;

/** Usuario actual, su rol y el cierre de sesión (HU-03 CA-6). */
export function UserMenu() {
  const { session, signOut } = useSession();
  const router = useRouter();
  if (!session) return null;

  function handleSignOut() {
    signOut();
    router.replace("/login");
  }

  return (
    <div className="flex items-center gap-3">
      <div className="hidden flex-col items-end sm:flex">
        <span className="text-sm font-medium">{session.user.username}</span>
        <Badge variant="secondary">{ROLE_LABEL[session.user.role]}</Badge>
      </div>
      <Button variant="outline" size="sm" onClick={handleSignOut} aria-label="Cerrar sesión">
        <LogOutIcon data-icon="inline-start" />
        <span className="hidden sm:inline">Cerrar sesión</span>
      </Button>
    </div>
  );
}
