import { vi } from "vitest";
import type { RepositorioDeCuota } from "../services/mailQuota.service";
import type { MailMessage } from "../types/mail.types";
import { diaUtc } from "../utils/mailFechas";

export const MENSAJE: MailMessage = {
  to: "destino@ejemplo.com",
  subject: "Asunto",
  html: "<p>Hola</p>",
  idempotencyKey: "0f8fad5b-d9cb-469f-a165-70867728950e",
};

/** Cuota en memoria con las mismas reglas que la de la base de datos. */
export function cuotaEnMemoria(consumo: Record<string, number> = {}) {
  const agotados = new Map<string, Date>();
  const degradados = new Map<string, Date>();
  const vigente = (fecha: Date | undefined, ahora: Date) => (fecha && fecha > ahora ? fecha : null);

  const cuota: RepositorioDeCuota = {
    estado: async (provider, ahora) => ({
      sentCount: consumo[provider] ?? 0,
      exhaustedUntil: vigente(agotados.get(provider), ahora),
      degradedUntil: vigente(degradados.get(provider), ahora),
    }),
    reservar: async (provider, limite, ahora) => {
      if ((consumo[provider] ?? 0) >= limite) return null;
      consumo[provider] = (consumo[provider] ?? 0) + 1;
      return diaUtc(ahora);
    },
    devolver: async (provider) => {
      consumo[provider] -= 1;
    },
    marcarAgotado: async (provider, hasta) => {
      agotados.set(provider, hasta);
    },
    marcarDegradado: async (provider, hasta) => {
      degradados.set(provider, hasta);
    },
  };

  return { cuota, consumo, agotados, degradados };
}

/** Reemplaza `fetch` y devuelve el mock para encadenar respuestas. */
export function fetchFalso() {
  const mock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", mock);
  return mock;
}

export function respuesta(status: number, body: unknown = {}, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers });
}
