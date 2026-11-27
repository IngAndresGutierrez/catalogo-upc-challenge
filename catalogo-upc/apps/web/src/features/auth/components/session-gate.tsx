"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { useSession } from "../session-provider";

const noopSubscribe = () => () => {};

/** false en el servidor y durante la hidratación; true después en el navegador. */
function useIsHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/**
 * La sesión vive en localStorage (PDF §7), que el servidor no puede leer: el servidor y la
 * hidratación muestran `fallback`, y ya en el navegador se decide entre el contenido y /login.
 */
export function SessionGate({
  children,
  fallback,
}: {
  children: React.ReactNode;
  fallback: React.ReactNode;
}) {
  const hydrated = useIsHydrated();
  const { session } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !session) router.replace("/login");
  }, [hydrated, session, router]);

  return hydrated && session ? children : fallback;
}
