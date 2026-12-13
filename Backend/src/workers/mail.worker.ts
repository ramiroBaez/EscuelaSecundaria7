import { randomUUID } from "node:crypto";
import { env } from "../config/env";
import type { MailJob } from "../generated/prisma/client";
import { crearProveedores } from "../providers/mail";
import * as cola from "../services/mailQueue.service";
import { cuotaEnBaseDeDatos } from "../services/mailQuota.service";
import { crearMailRouter, type MailRouter } from "../services/mailRouter.service";
import { estaSuprimido } from "../services/mailSuppression.service";
import { esperaDeReintento } from "../utils/mailBackoff";

export interface OpcionesWorker {
  router: MailRouter;
  workerId: string;
  tamanioLote: number;
  intervaloMs: number;
  minutosBloqueo: number;
}

export function crearMailWorker(opciones: OpcionesWorker) {
  const { router, workerId, tamanioLote, intervaloMs, minutosBloqueo } = opciones;
  let detenido = false;
  let temporizador: NodeJS.Timeout | undefined;
  let enCurso: Promise<unknown> = Promise.resolve();

  async function procesar(job: MailJob): Promise<void> {
    if (!(await cola.renovarBloqueo(job.id, workerId))) return;

    if (await estaSuprimido(job.to)) {
      await cola.cerrarJob(job.id, workerId, { status: "SUPPRESSED", attempts: { decrement: 1 } });
      return;
    }

    const resultado = await router.despachar({
      to: job.to,
      subject: job.subject,
      html: job.html,
      text: job.text,
      idempotencyKey: job.providerKey,
    });

    switch (resultado.tipo) {
      case "enviado":
        await cola.cerrarJob(job.id, workerId, {
          status: "SENT",
          providerUsed: resultado.provider,
          externalMessageId: resultado.externalMessageId,
          sentAt: new Date(),
          lastError: null,
        });
        break;
      case "rechazado":
        await cola.cerrarJob(job.id, workerId, {
          status: "FAILED",
          providerUsed: resultado.provider,
          lastError: resultado.error,
        });
        break;
      case "fallido":
        await cola.cerrarJob(
          job.id,
          workerId,
          job.attempts >= job.maxAttempts
            ? { status: "FAILED", lastError: resultado.error }
            : {
                status: "PENDING",
                nextAttemptAt: new Date(Date.now() + esperaDeReintento(job.attempts)),
                lastError: resultado.error,
              },
        );
        break;
      case "sinProveedor":
        await cola.cerrarJob(job.id, workerId, {
          status: "PENDING",
          nextAttemptAt: resultado.reintentarEn,
          attempts: { decrement: 1 },
          lastError: resultado.error,
        });
        break;
    }
  }

  /** Procesa un lote. Devuelve cuántos jobs reclamó. */
  async function ejecutarUnaVez(): Promise<number> {
    await cola.recuperarColgados(minutosBloqueo);
    const jobs = await cola.reclamarLote(workerId, tamanioLote);

    // En serie: no dispara el límite de ritmo de los proveedores.
    for (const job of jobs) {
      try {
        if (detenido) await cola.soltarJob(job.id, workerId);
        else await procesar(job);
      } catch (error) {
        // Queda en PROCESSING y se recupera al vencer el bloqueo.
        console.error(`Correo: error al procesar el job ${job.id}`, error);
      }
    }
    return jobs.length;
  }

  function programar(demoraMs: number): void {
    if (detenido) return;
    temporizador = setTimeout(() => {
      enCurso = ejecutarUnaVez()
        // Con el lote lleno quedan pendientes: se sigue sin esperar.
        .then((cantidad) => programar(cantidad === tamanioLote ? 0 : intervaloMs))
        .catch((error) => {
          console.error("Correo: falló el ciclo del worker", error);
          programar(intervaloMs);
        });
    }, demoraMs);
  }

  return {
    ejecutarUnaVez,
    iniciar(): void {
      detenido = false;
      programar(0);
    },
    /** Termina el envío en curso, devuelve el resto del lote a la cola y no reclama más. */
    async detener(): Promise<void> {
      detenido = true;
      clearTimeout(temporizador);
      await enCurso;
    },
  };
}

export type MailWorker = ReturnType<typeof crearMailWorker>;

/** Arranca el worker según el entorno; `null` si está apagado o no hay proveedores. */
export function iniciarMailWorker(): MailWorker | null {
  if (!env.MAIL_WORKER_ENABLED || env.MAIL_PROVIDERS_ORDER.length === 0) return null;

  const worker = crearMailWorker({
    router: crearMailRouter({
      providers: crearProveedores(),
      cuota: cuotaEnBaseDeDatos,
      degradadoMs: env.MAIL_DEGRADED_MINUTES * 60_000,
      esperaPorDefectoMs: env.MAIL_RESCHEDULE_FALLBACK_MINUTES * 60_000,
    }),
    workerId: randomUUID(),
    tamanioLote: env.MAIL_BATCH_SIZE,
    intervaloMs: env.MAIL_WORKER_INTERVAL_MS,
    minutosBloqueo: env.MAIL_LOCK_TIMEOUT_MINUTES,
  });
  worker.iniciar();
  console.log(`Worker de correo activo (${env.MAIL_PROVIDERS_ORDER.join(", ")})`);
  return worker;
}
