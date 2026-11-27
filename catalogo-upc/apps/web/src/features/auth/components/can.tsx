"use client";

import { useSession } from "../session-provider";
import type { UserRole } from "../types";

interface CanProps {
  role: UserRole;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Muestra `children` solo al rol indicado (HU-04 CA-3). Es solo UX: la autorización
 * real la hace la API con un 403 (D-19).
 */
export function Can({ role, children, fallback = null }: CanProps) {
  const { session } = useSession();
  return session?.user.role === role ? children : fallback;
}
