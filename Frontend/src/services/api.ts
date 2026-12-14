const CLAVE_TOKEN = "token";

/** Nombre del evento que dispara `apiFetch` ante un 401 con token (sesión vencida/inválida). */
export const EVENTO_SESION_EXPIRADA = "sesion-expirada";

/** Error de una llamada a la API: conserva el código HTTP además del mensaje. */
export class ApiError extends Error {
  status: number;
  constructor(mensaje: string, status: number) {
    super(mensaje);
    this.name = "ApiError";
    this.status = status;
  }

  /** 401: no hay identidad válida (falta token, es inválido, o venció). */
  get esNoAutenticado() {
    return this.status === 401;
  }

  /** 403: la identidad es válida pero al usuario le falta el rol/permiso requerido. */
  get esProhibido() {
    return this.status === 403;
  }
}

/**
 * Único punto de acceso al token en localStorage: evita que cada
 * componente lea/escriba la clave por su cuenta y facilite auditar
 * dónde vive el JWT en el cliente.
 */
export function guardarToken(token: string) {
  localStorage.setItem(CLAVE_TOKEN, token);
}

export function obtenerToken(): string | null {
  return localStorage.getItem(CLAVE_TOKEN);
}

export function borrarToken() {
  localStorage.removeItem(CLAVE_TOKEN);
}

/**
 * Puerta de salida única hacia el backend.
 *
 * - Arma la URL con VITE_API_URL.
 * - Inyecta el Authorization: Bearer solo si hay token guardado.
 * - Parsea la respuesta como JSON, pero si el backend devuelve un 404
 *   en HTML (por ejemplo, un proxy o el propio Express antes de que
 *   se registren las rutas) no explota intentando `res.json()`.
 * - Si `res.ok` es falso, lanza el mensaje real que mandó el backend
 *   (`{ mensaje }`, formato de nuestro errorHandler) en vez de un
 *   error genérico.
 * - Un 401 con token enviado significa que la sesión dejó de ser válida
 *   (venció, o el usuario fue desactivado): borra el token y despacha
 *   `EVENTO_SESION_EXPIRADA`, que escucha `AuthProvider` en un solo lugar,
 *   desacoplado de este cliente HTTP (no conoce React ni el router). Un 401
 *   del login con credenciales inválidas no lleva token, así que no dispara
 *   el evento: esa pantalla ya maneja su propio error.
 */
export async function apiFetch<T>(
  path: string,
  opciones: RequestInit = {},
): Promise<T> {
  const token = obtenerToken();

  const headers = new Headers(opciones.headers);
  if (!headers.has("Content-Type") && opciones.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    ...opciones,
    headers,
  });

  const cuerpo = await leerCuerpo(res);

  if (!res.ok) rechazar(res, cuerpo, token);

  return cuerpo as T;
}

const leerCuerpo = async (res: Response): Promise<unknown> =>
  (res.headers.get("content-type") ?? "").includes("application/json")
    ? res.json().catch(() => null)
    : res.text();

/** Errores de la API, comunes a las respuestas JSON y a las descargas. */
function rechazar(res: Response, cuerpo: unknown, token: string | null): never {
  const mensaje =
    cuerpo && typeof cuerpo === "object" && "mensaje" in cuerpo
      ? String((cuerpo as { mensaje: unknown }).mensaje)
      : `Error ${res.status}: ${res.statusText}`;

  if (res.status === 401 && token) {
    borrarToken();
    window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
  }

  throw new ApiError(mensaje, res.status);
}

/** Nombre que propone el servidor; `filename*` conserva tildes y eñes. */
function nombreDeDescarga(disposicion: string): string {
  const extendido = /filename\*=UTF-8''([^;]+)/i.exec(disposicion)?.[1];
  if (extendido) return decodeURIComponent(extendido);
  return /filename="?([^";]+)"?/i.exec(disposicion)?.[1] ?? "descarga";
}

/** Descarga un archivo de la API, con la misma sesión y los mismos errores que `apiFetch`. */
export async function descargarArchivo(path: string): Promise<void> {
  const token = obtenerToken();
  const res = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) rechazar(res, await leerCuerpo(res), token);

  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(await res.blob());
  enlace.download = nombreDeDescarga(res.headers.get("content-disposition") ?? "");
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}
