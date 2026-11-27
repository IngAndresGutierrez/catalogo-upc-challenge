/** Cuerpo de error de la API (D-11). */
interface ApiErrorBody {
  statusCode?: number;
  message?: string;
  fields?: Record<string, string>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Query = Record<string, string | number | undefined>;

interface ReadOptions {
  query?: Query;
  /** false en rutas públicas (login): no envía token ni dispara el cierre de sesión ante un 401. */
  auth?: boolean;
}

interface WriteOptions extends ReadOptions {
  body?: Record<string, unknown>;
}

export interface HttpClientConfig {
  baseUrl: string;
  jwtSecret: string;
  getToken: () => string | null;
  /** Se invoca cuando la API rechaza el token de la sesión (401 en una petición autenticada). */
  onUnauthorized?: () => void;
  fetch?: typeof fetch;
}

const NETWORK_ERROR = "No se pudo conectar con la API. Verifica que esté en ejecución.";

/**
 * Cliente HTTP único del Front (PDF §7, D-09):
 * - `X-Jwt-Secret` en todas las peticiones, incluido el login.
 * - Lecturas: token en `Authorization: Bearer`.
 * - Escrituras: token en el body (campo `token`) junto con los datos.
 */
export function createHttpClient(config: HttpClientConfig) {
  const doFetch = config.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  async function request<T>(
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    path: string,
    { query, auth = true, body }: WriteOptions = {},
  ): Promise<T> {
    const headers = new Headers({ "X-Jwt-Secret": config.jwtSecret, Accept: "application/json" });
    const token = auth ? config.getToken() : null;
    const isRead = method === "GET";
    let payload: string | undefined;

    if (isRead) {
      if (token) headers.set("Authorization", `Bearer ${token}`);
    } else {
      headers.set("Content-Type", "application/json");
      payload = JSON.stringify(token ? { ...body, token } : (body ?? {}));
    }

    let response: Response;
    try {
      response = await doFetch(buildUrl(config.baseUrl, path, query), {
        method,
        headers,
        body: payload,
      });
    } catch {
      throw new ApiError(NETWORK_ERROR, 0);
    }

    const data = await parseJson(response);
    if (!response.ok) {
      const error = data as ApiErrorBody | null;
      if (response.status === 401 && auth) config.onUnauthorized?.();
      throw new ApiError(
        error?.message ?? `Error ${response.status}`,
        response.status,
        error?.fields ?? {},
      );
    }
    return data as T;
  }

  return {
    get: <T>(path: string, options?: ReadOptions) => request<T>("GET", path, options),
    post: <T>(path: string, options?: WriteOptions) => request<T>("POST", path, options),
    put: <T>(path: string, options?: WriteOptions) => request<T>("PUT", path, options),
    patch: <T>(path: string, options?: WriteOptions) => request<T>("PATCH", path, options),
    delete: <T>(path: string, options?: WriteOptions) => request<T>("DELETE", path, options),
  };
}

export type HttpClient = ReturnType<typeof createHttpClient>;

function buildUrl(baseUrl: string, path: string, query?: Query): string {
  const url = new URL(path, baseUrl);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url.toString();
}

async function parseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { message: text };
  }
}
