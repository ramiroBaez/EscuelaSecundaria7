import {
  MailError,
  PermanentDeliveryError,
  ProviderAuthError,
  TransientProviderError,
} from "../../errors/mail.error";

export interface RespuestaProveedor {
  status: number;
  ok: boolean;
  headers: Headers;
  /** Cuerpo JSON ya leído; objeto vacío si no vino o no era JSON. */
  body: Record<string, unknown>;
}

/** POST de JSON con timeout explícito. Los fallos de red salen como `TransientProviderError`. */
export async function postJson(
  provider: string,
  url: string,
  opciones: { headers: Record<string, string>; body: unknown; timeoutMs: number },
): Promise<RespuestaProveedor> {
  try {
    const respuesta = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", ...opciones.headers },
      body: JSON.stringify(opciones.body),
      signal: AbortSignal.timeout(opciones.timeoutMs),
    });
    const body = (await respuesta.json().catch(() => ({}))) as Record<string, unknown> | null;

    return { status: respuesta.status, ok: respuesta.ok, headers: respuesta.headers, body: body ?? {} };
  } catch (error) {
    const motivo = error instanceof Error ? error.message : String(error);
    throw new TransientProviderError(provider, `sin respuesta (${motivo})`);
  }
}

/** Interpreta `Retry-After` (segundos o fecha HTTP) o un contador de segundos. */
export function leerEspera(valor: string | null, ahora: Date = new Date()): Date | null {
  if (!valor) return null;

  const segundos = Number(valor);
  if (Number.isFinite(segundos)) return new Date(ahora.getTime() + Math.max(0, segundos) * 1000);

  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/** Clasificación de un error HTTP que no es de cuota (eso lo resuelve cada adaptador). */
export function errorPorEstado(provider: string, status: number, detalle: string): MailError {
  const mensaje = `HTTP ${status} ${detalle}`.trim();

  if (status === 401 || status === 403) return new ProviderAuthError(provider, mensaje);
  // 408 y 409 (pedido igual todavía en curso) se resuelven reintentando.
  if (status >= 500 || status === 408 || status === 409) {
    return new TransientProviderError(provider, mensaje);
  }
  return new PermanentDeliveryError(provider, mensaje);
}
