import { createSessionStore, SESSION_STORAGE_KEY } from "./session";

function token(payload: object) {
  const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${enc({ alg: "HS256", typ: "JWT" })}.${enc(payload)}.firma`;
}

const ADMIN_TOKEN = token({ sub: 1, username: "admin@prueba.local", role: "admin" });

describe("sessionStore (HU-03 CA-4 y CA-6)", () => {
  beforeEach(() => localStorage.clear());

  it("guarda el token en localStorage para mantener la sesión entre recargas", () => {
    const store = createSessionStore();
    store.signIn(ADMIN_TOKEN);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBe(ADMIN_TOKEN);
    expect(createSessionStore().getSnapshot()).toEqual({
      token: ADMIN_TOKEN,
      user: { id: 1, username: "admin@prueba.local", role: "admin" },
    });
  });

  it("cerrar sesión descarta el token", () => {
    const store = createSessionStore();
    store.signIn(ADMIN_TOKEN);
    store.signOut();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(store.getSnapshot()).toBeNull();
  });

  it("notifica a los suscriptores al iniciar y cerrar sesión", () => {
    const store = createSessionStore();
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);
    store.signIn(ADMIN_TOKEN);
    store.signOut();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it("devuelve el mismo snapshot mientras no cambie (useSyncExternalStore)", () => {
    const store = createSessionStore();
    store.signIn(ADMIN_TOKEN);
    expect(store.getSnapshot()).toBe(store.getSnapshot());
  });

  it("un token corrupto en localStorage se descarta", () => {
    localStorage.setItem(SESSION_STORAGE_KEY, "basura");
    expect(createSessionStore().getSnapshot()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it("un token con un rol desconocido se descarta", () => {
    localStorage.setItem(SESSION_STORAGE_KEY, token({ sub: 1, username: "x", role: "root" }));
    expect(createSessionStore().getSnapshot()).toBeNull();
  });
});
