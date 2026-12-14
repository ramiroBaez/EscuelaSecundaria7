import { randomUUID } from "node:crypto";
import { env } from "../config/env";
import { AppError } from "../errors/app.error";
import { Prisma, type MailJob } from "../generated/prisma/client";
import { crearProveedores } from "../providers/mail";
import * as cola from "../services/mailQueue.service";
import { cuotaEnBaseDeDatos } from "../services/mailQuota.service";
import { crearMailRouter, type MailRouter, type ResultadoEnvio } from "../services/mailRouter.service";
import { estaSuprimido } from "../services/mailSuppression.service";
import type { AdjuntoEncolado, GeneradorDeAdjunto, MailAttachment, MailMessage } from "../types/mail.types";
import { descifrar } from "../utils/cifrado";
import { esperaDeReintento } from "../utils/mailBackoff";

export interface OpcionesWorker {
  router: MailRouter;
  workerId: string;
  tamanioLote: number;
  intervaloMs: number;
  minutosBloqueo: number;
  /** Por `referencia.tipo`. Los aporta quien arranca el worker: el módulo no conoce los reportes. */
  generadores?: Record<string, GeneradorDeAdjunto>;
  maxBytesAdjuntos?: number;
}

const adjuntosDe = (job: MailJob) => (job.attachments ?? []) as unknown as AdjuntoEncolado[];

/** Lo que se borra cuando un job ya no se va a volver a enviar. */
function limpieza(job: MailJob): Prisma.MailJobUpdateManyMutationInput {
  return {
    ...(job.sensitive ? { html: null, text: null } : {}),
    ...(adjuntosDe(job).some((adjunto) => "contenido" in adjunto) ? { attachments: Prisma.DbNull } : {}),
  };
}

export function crearMailWorker(opciones: OpcionesWorker) {
  const { router, workerId, tamanioLote, intervaloMs, minutosBloqueo, generadores = {} } = opciones;
  const maxBytesAdjuntos = opciones.maxBytesAdjuntos ?? env.MAIL_MAX_ATTACHMENT_BYTES;
  let detenido = false;
  let temporizador: NodeJS.Timeout | undefined;
  let enCurso: Promise<unknown> = Promise.resolve();

  async function armarAdjuntos(job: MailJob): Promise<MailAttachment[]> {
    const adjuntos: MailAttachment[] = [];
    let total = 0;

    for (const adjunto of adjuntosDe(job)) {
      const { filename, contentType } = adjunto;
      let content: Buffer;
      if ("contenido" in adjunto) {
        content = Buffer.from(adjunto.contenido, "base64");
      } else {
        const generar = generadores[adjunto.referencia.tipo];
        if (!generar) throw new AppError(500, `No hay generador para "${adjunto.referencia.tipo}"`);
        content = await generar(adjunto.referencia.datos, job.createdAt);
      }

      total += content.length;
      if (total > maxBytesAdjuntos) throw new AppError(413, "Los adjuntos superan el tamaño máximo");
      adjuntos.push({ filename, contentType, content });
    }
    return adjuntos;
  }

  async function armarMensaje(job: MailJob): Promise<MailMessage> {
    const abrir = (valor: string | null) => (job.sensitive && valor !== null ? descifrar(valor) : valor);
    const attachments = await armarAdjuntos(job);

    return {
      to: job.to,
      subject: job.subject,
      html: abrir(job.html),
      text: abrir(job.text),
      idempotencyKey: job.providerKey,
      ...(attachments.length > 0 ? { attachments } : {}),
    };
  }

  /** Cierra el job sin volver a intentarlo. */
  async function terminar(job: MailJob, datos: Prisma.MailJobUpdateManyMutationInput): Promise<void> {
    await cola.cerrarJob(job.id, workerId, { ...datos, ...limpieza(job) });
  }

  /** Reintento con backoff, o fallo definitivo si ya no quedan intentos. */
  async function reintentar(job: MailJob, error: string): Promise<void> {
    if (job.attempts >= job.maxAttempts) return terminar(job, { status: "FAILED", lastError: error });

    await cola.cerrarJob(job.id, workerId, {
      status: "PENDING",
      nextAttemptAt: new Date(Date.now() + esperaDeReintento(job.attempts)),
      lastError: error,
    });
  }

  async function procesar(job: MailJob): Promise<void> {
    if (!(await cola.renovarBloqueo(job.id, workerId))) return;

    if (job.expiresAt && job.expiresAt <= new Date()) {
      return terminar(job, {
        status: "FAILED",
        attempts: { decrement: 1 },
        lastError: "Venció antes de poder enviarse",
      });
    }
    if (await estaSuprimido(job.to)) {
      return terminar(job, { status: "SUPPRESSED", attempts: { decrement: 1 } });
    }

    let mensaje: MailMessage;
    try {
      mensaje = await armarMensaje(job);
    } catch (error) {
      const detalle = `No se pudo armar el correo: ${error instanceof Error ? error.message : String(error)}`;
      // Una regla de negocio (p. ej. ya no corresponde el certificado) no cambia al reintentar.
      if (error instanceof AppError) return terminar(job, { status: "FAILED", lastError: detalle });
      return reintentar(job, detalle);
    }

    const resultado: ResultadoEnvio = await router.despachar(mensaje);

    switch (resultado.tipo) {
      case "enviado":
        await terminar(job, {
          status: "SENT",
          providerUsed: resultado.provider,
          externalMessageId: resultado.externalMessageId,
          sentAt: new Date(),
          lastError: null,
        });
        break;
      case "rechazado":
        await terminar(job, {
          status: "FAILED",
          providerUsed: resultado.provider,
          lastError: resultado.error,
        });
        break;
      case "fallido":
        await reintentar(job, resultado.error);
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
export function iniciarMailWorker(generadores?: Record<string, GeneradorDeAdjunto>): MailWorker | null {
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
    generadores,
  });
  worker.iniciar();
  console.log(`Worker de correo activo (${env.MAIL_PROVIDERS_ORDER.join(", ")})`);
  return worker;
}
