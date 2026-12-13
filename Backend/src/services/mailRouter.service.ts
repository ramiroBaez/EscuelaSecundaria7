import {
  MailError,
  PermanentDeliveryError,
  ProviderAuthError,
  QuotaExceededError,
  TransientProviderError,
} from "../errors/mail.error";
import type { MailMessage, MailProvider } from "../types/mail.types";
import { proximaMedianocheUtc } from "../utils/mailFechas";
import type { RepositorioDeCuota } from "./mailQuota.service";

export type ResultadoEnvio =
  | { tipo: "enviado"; provider: string; externalMessageId: string | null }
  /** Rechazo definitivo: el job no se reintenta. */
  | { tipo: "rechazado"; provider: string; error: string }
  /** Falló por algo pasajero o de credenciales: consume un intento. */
  | { tipo: "fallido"; error: string }
  /** Ningún proveedor con cupo: se reprograma sin consumir intento. */
  | { tipo: "sinProveedor"; reintentarEn: Date; error: string };

export interface OpcionesRouter {
  providers: MailProvider[];
  cuota: RepositorioDeCuota;
  degradadoMs: number;
  /** Espera cuando no se puede calcular cuándo se libera un proveedor. */
  esperaPorDefectoMs: number;
  ahora?: () => Date;
}

export function crearMailRouter(opciones: OpcionesRouter) {
  const { providers, cuota, degradadoMs, esperaPorDefectoMs, ahora = () => new Date() } = opciones;

  /** Primer momento en que alguno de los proveedores vuelve a estar disponible. */
  async function proximaDisponibilidad(): Promise<Date> {
    const momento = ahora();
    const libres = await Promise.all(
      providers.map(async (provider) => {
        const estado = await cuota.estado(provider.name, momento);
        const bloqueos = [estado.exhaustedUntil, estado.degradedUntil];
        if (estado.sentCount >= provider.dailyLimit) bloqueos.push(proximaMedianocheUtc(momento));
        return Math.max(0, ...bloqueos.map((f) => f?.getTime() ?? 0));
      }),
    );
    const futuros = libres.filter((t) => t > momento.getTime());

    return new Date(futuros.length > 0 ? Math.min(...futuros) : momento.getTime() + esperaPorDefectoMs);
  }

  async function despachar(message: MailMessage): Promise<ResultadoEnvio> {
    const errores: string[] = [];
    let huboFallo = false;

    for (const provider of providers) {
      const momento = ahora();
      const estado = await cuota.estado(provider.name, momento);
      if (estado.exhaustedUntil || estado.degradedUntil) continue;

      const dia = await cuota.reservar(provider.name, provider.dailyLimit, momento);
      if (!dia) continue;

      try {
        const { externalMessageId } = await provider.send(message);
        return { tipo: "enviado", provider: provider.name, externalMessageId };
      } catch (error) {
        const fallo =
          error instanceof MailError
            ? error
            : new TransientProviderError(provider.name, error instanceof Error ? error.message : String(error));
        errores.push(fallo.message);

        // Ante un timeout o un 5xx el cupo no se devuelve: el proveedor pudo haberlo enviado.
        if (!(fallo instanceof TransientProviderError)) {
          await cuota.devolver(provider.name, dia);
        }

        if (fallo instanceof PermanentDeliveryError) {
          return { tipo: "rechazado", provider: provider.name, error: fallo.message };
        }
        if (fallo instanceof QuotaExceededError) {
          await cuota.marcarAgotado(provider.name, fallo.retryAfter, momento);
          continue;
        }
        if (fallo instanceof ProviderAuthError) {
          console.error(`Correo: credenciales rechazadas, proveedor degradado. ${fallo.message}`);
          await cuota.marcarDegradado(provider.name, new Date(momento.getTime() + degradadoMs), momento);
        }
        huboFallo = true;
      }
    }

    const error = errores.join(" | ") || "Sin proveedores disponibles";
    if (huboFallo) return { tipo: "fallido", error };

    return { tipo: "sinProveedor", reintentarEn: await proximaDisponibilidad(), error };
  }

  return { despachar };
}

export type MailRouter = ReturnType<typeof crearMailRouter>;
