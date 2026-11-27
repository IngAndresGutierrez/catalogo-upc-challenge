import { Session, SessionUser, USER_ROLES, UserRole } from "./types";

/** El token se guarda en localStorage para mantener la sesión entre recargas (PDF §7). */
export const SESSION_STORAGE_KEY = "catalogo-upc.accessToken";

type Listener = () => void;

/**
 * Store externo de la sesión, consumido con useSyncExternalStore. El rol se lee del
 * payload del JWT solo para la UI; la autorización real la hace la API (HU-04).
 */
export function createSessionStore(storage: () => Storage | null = browserStorage) {
  const listeners = new Set<Listener>();
  let cached: { token: string | null; session: Session | null } | null = null;

  function read(): Session | null {
    const token = storage()?.getItem(SESSION_STORAGE_KEY) ?? null;
    if (cached && cached.token === token) return cached.session;

    const user = token ? decodeUser(token) : null;
    if (token && !user) storage()?.removeItem(SESSION_STORAGE_KEY);
    const session = token && user ? { token, user } : null;
    cached = { token: session ? token : null, session };
    return session;
  }

  function emit() {
    for (const listener of listeners) listener();
  }

  return {
    getSnapshot: read,
    getToken: () => read()?.token ?? null,
    subscribe(listener: Listener) {
      listeners.add(listener);
      // Sincroniza pestañas: cerrar sesión en una la cierra en las demás.
      const onStorage = (event: StorageEvent) => {
        if (event.key === SESSION_STORAGE_KEY) listener();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    signIn(token: string) {
      if (!decodeUser(token)) throw new Error("El token recibido no es válido");
      storage()?.setItem(SESSION_STORAGE_KEY, token);
      emit();
    },
    signOut() {
      storage()?.removeItem(SESSION_STORAGE_KEY);
      emit();
    },
  };
}

export type SessionStore = ReturnType<typeof createSessionStore>;

function browserStorage(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

function decodeUser(token: string): SessionUser | null {
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const { sub, username, role } = JSON.parse(json) as Record<string, unknown>;
    if (
      typeof sub !== "number" ||
      typeof username !== "string" ||
      !USER_ROLES.includes(role as UserRole)
    ) {
      return null;
    }
    return { id: sub, username, role: role as UserRole };
  } catch {
    return null;
  }
}
