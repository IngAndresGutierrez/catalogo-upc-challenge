"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, use, useCallback, useMemo, useSyncExternalStore } from "react";
import { sessionStore } from "@/lib/api";
import { requestAccessToken } from "./api";
import { LoginValues } from "./schemas";
import { Session } from "./types";

interface SessionContextValue {
  session: Session | null;
  signIn: (values: LoginValues) => Promise<void>;
  signOut: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

const serverSnapshot = () => null;

/** Única pieza que sabe cómo se guarda la sesión; el resto de la app usa useSession(). */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const session = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
    serverSnapshot,
  );

  const signIn = useCallback(async (values: LoginValues) => {
    const { accessToken } = await requestAccessToken(values);
    sessionStore.signIn(accessToken);
  }, []);

  const signOut = useCallback(() => {
    sessionStore.signOut();
    queryClient.clear();
  }, [queryClient]);

  const value = useMemo(() => ({ session, signIn, signOut }), [session, signIn, signOut]);
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionContextValue {
  const context = use(SessionContext);
  if (!context) throw new Error("useSession debe usarse dentro de <SessionProvider>");
  return context;
}
