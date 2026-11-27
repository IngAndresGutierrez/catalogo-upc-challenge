import { ApiError, createHttpClient } from "./http-client";

const SECRET = "goes-challenge-jwt-secret";

/** jsdom no trae Response: basta con lo que usa el cliente (ok, status, text). */
function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

function setup(token: string | null = "tkn") {
  const fetchMock = jest.fn<Promise<Response>, [string, RequestInit?]>(async () =>
    jsonResponse({ ok: true }),
  );
  const onUnauthorized = jest.fn();
  const client = createHttpClient({
    baseUrl: "http://api.test",
    jwtSecret: SECRET,
    getToken: () => token,
    onUnauthorized,
    fetch: fetchMock as unknown as typeof fetch,
  });
  const lastCall = () => {
    const [url, init] = fetchMock.mock.calls.at(-1)!;
    return { url, init: init!, headers: new Headers(init!.headers) };
  };
  return { client, fetchMock, onUnauthorized, lastCall };
}

describe("httpClient (HU-03 CA-4, D-09)", () => {
  it("GET envía X-Jwt-Secret y el token en Authorization: Bearer", async () => {
    const { client, lastCall } = setup();
    await client.get("/categories");
    const { url, init, headers } = lastCall();
    expect(url).toBe("http://api.test/categories");
    expect(init.method).toBe("GET");
    expect(headers.get("X-Jwt-Secret")).toBe(SECRET);
    expect(headers.get("Authorization")).toBe("Bearer tkn");
    expect(init.body).toBeUndefined();
  });

  it("GET agrega la query string", async () => {
    const { client, lastCall } = setup();
    await client.get("/auth/login", { query: { username: "a@b.c", password: "P&ss!" }, auth: false });
    expect(lastCall().url).toBe("http://api.test/auth/login?username=a%40b.c&password=P%26ss%21");
  });

  it.each(["post", "put", "patch", "delete"] as const)(
    "%s envía el token en el body (campo token) y no en Authorization",
    async (method) => {
      const { client, lastCall } = setup();
      await client[method]("/products", { body: { upcCode: "795106933306" } });
      const { init, headers } = lastCall();
      expect(init.method).toBe(method.toUpperCase());
      expect(headers.get("X-Jwt-Secret")).toBe(SECRET);
      expect(headers.get("Authorization")).toBeNull();
      expect(headers.get("Content-Type")).toBe("application/json");
      expect(JSON.parse(init.body as string)).toEqual({ upcCode: "795106933306", token: "tkn" });
    },
  );

  it("las peticiones públicas (login) no llevan token pero sí X-Jwt-Secret", async () => {
    const { client, lastCall } = setup();
    await client.get("/auth/login", { auth: false });
    const { headers } = lastCall();
    expect(headers.get("Authorization")).toBeNull();
    expect(headers.get("X-Jwt-Secret")).toBe(SECRET);
  });

  it("devuelve el JSON de la respuesta", async () => {
    const { client } = setup();
    await expect(client.get("/x")).resolves.toEqual({ ok: true });
  });

  it("un error de la API se convierte en ApiError con status, mensaje y fields", async () => {
    const { client, fetchMock } = setup();
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
          statusCode: 400,
          error: "Bad Request",
          message: "upcCode es obligatorio",
          fields: { upcCode: "upcCode es obligatorio" },
        }, 400),
    );
    const error = await client.post("/products", { body: {} }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      message: "upcCode es obligatorio",
      fields: { upcCode: "upcCode es obligatorio" },
    });
  });

  it("un 401 en una petición autenticada avisa para cerrar la sesión", async () => {
    const { client, fetchMock, onUnauthorized } = setup();
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ statusCode: 401, message: "Token inválido" }, 401),
    );
    await expect(client.get("/categories")).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("un 401 del login (credenciales inválidas) no cierra la sesión", async () => {
    const { client, fetchMock, onUnauthorized } = setup(null);
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ statusCode: 401, message: "La contraseña es incorrecta" }, 401),
    );
    await expect(client.get("/auth/login", { auth: false })).rejects.toMatchObject({
      message: "La contraseña es incorrecta",
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("sin conexión con la API → ApiError con status 0 y mensaje claro", async () => {
    const { client, fetchMock } = setup();
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(client.get("/x")).rejects.toMatchObject({
      status: 0,
      message: "No se pudo conectar con la API. Verifica que esté en ejecución.",
    });
  });
});
