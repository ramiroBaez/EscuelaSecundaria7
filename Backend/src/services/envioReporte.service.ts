import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { NoEncontradoError, SolicitudInvalidaError } from "../errors/app.error";
import { correoDeReporte } from "../templates/mail/reporte";
import { emailSchema } from "../validations/common.validation";
import type { EnvioReporteInput } from "../validations/envioReporte.validation";
import { mailService } from "./mail.service";
import { estaSuprimido } from "./mailSuppression.service";
import { generarReporte } from "./reporteArchivo.service";
import { resolverCiclo } from "./reportes.service";

/** Dentro de esta ventana, repetir el mismo envío devuelve el anterior (doble clic). */
const VENTANA_REPETIDO_MS = 5 * 60_000;

export type MotivoOmitido = "NO_EMAIL" | "INVALID_EMAIL" | "SUPPRESSED" | "INACTIVE";

export interface ResultadoEnvioReporte {
  queued: { contactId: number; nombre: string; email: string; jobId: number; repetido: boolean }[];
  skipped: { contactId: number; nombre: string; motivo: MotivoOmitido }[];
}

type Contacto = { id: number; nombre: string; apellido: string; email: string; activo: boolean };

const nombreCompleto = (p: { nombre: string; apellido: string }) => `${p.nombre} ${p.apellido}`;

async function motivoParaOmitir(contacto: Contacto): Promise<MotivoOmitido | null> {
  if (!contacto.activo) return "INACTIVE";
  if (!contacto.email.trim()) return "NO_EMAIL";
  if (!emailSchema.safeParse(contacto.email.trim()).success) return "INVALID_EMAIL";
  return (await estaSuprimido(contacto.email)) ? "SUPPRESSED" : null;
}

/** Encola un correo por cada contacto de emergencia, con el reporte en PDF. */
export async function enviarReporte(
  usuarioId: number,
  { estudianteDni, tipo, cicloLectivoId, contactIds }: EnvioReporteInput,
): Promise<ResultadoEnvioReporte> {
  const estudiante = await prisma.estudiante.findUnique({
    where: { dni: estudianteDni },
    include: { contactosEmergencia: { orderBy: { id: "asc" } } },
  });
  if (!estudiante) throw new NoEncontradoError("No existe un estudiante con ese DNI");

  const contactos: Contacto[] = estudiante.contactosEmergencia;
  const pedidos = contactIds ? new Set(contactIds) : null;
  const ajenos = [...(pedidos ?? [])].filter((id) => !contactos.some((c) => c.id === id));
  if (ajenos.length > 0) {
    throw new SolicitudInvalidaError("Hay contactos que no son de este estudiante", { contactIds: ajenos });
  }

  const elegidos = contactos.filter((c) => (pedidos ? pedidos.has(c.id) : c.activo));
  if (elegidos.length === 0) {
    throw new SolicitudInvalidaError("El estudiante no tiene contactos de emergencia activos");
  }

  // El ciclo queda fijado al pedir el envío, aunque el worker genere el archivo después.
  const cicloId = tipo === "boletin" ? (await resolverCiclo(cicloLectivoId)).id : null;

  // Se genera una vez para fallar acá (y no en la cola) si no corresponde o pesa demasiado.
  const reporte = await generarReporte(tipo, estudianteDni, cicloId, new Date());
  if (reporte.pdf.length > env.MAIL_MAX_ATTACHMENT_BYTES) {
    throw new SolicitudInvalidaError("El reporte supera el tamaño máximo de adjuntos");
  }

  const skipped: ResultadoEnvioReporte["skipped"] = [];
  const destinatarios: Contacto[] = [];
  for (const contacto of elegidos) {
    const motivo = await motivoParaOmitir(contacto);
    if (motivo) skipped.push({ contactId: contacto.id, nombre: nombreCompleto(contacto), motivo });
    else destinatarios.push(contacto);
  }
  if (destinatarios.length === 0) return { queued: [], skipped };

  const queued = await prisma.$transaction(async (tx) => {
    const ahora = Date.now();
    const recientes = await tx.envioReporteDestinatario.findMany({
      where: {
        envio: {
          estudianteDni,
          tipoReporte: tipo,
          cicloLectivoId: cicloId,
          createdAt: { gt: new Date(ahora - VENTANA_REPETIDO_MS) },
        },
      },
      orderBy: { id: "asc" },
    });
    const jobs = await tx.mailJob.findMany({
      where: { id: { in: recientes.map((r) => r.mailJobId) } },
      select: { id: true, status: true },
    });
    const fallidos = new Set(jobs.filter((j) => j.status === "FAILED" || j.status === "SUPPRESSED").map((j) => j.id));

    const resultado: ResultadoEnvioReporte["queued"] = [];
    const nuevos: { contactoId: number; email: string; mailJobId: number }[] = [];

    for (const contacto of destinatarios) {
      const email = contacto.email.trim().toLowerCase();
      const base = { contactId: contacto.id, nombre: nombreCompleto(contacto), email };
      const anteriores = recientes.filter((r) => r.contactoId === contacto.id && r.email === email);
      const vigente = anteriores.find((r) => !fallidos.has(r.mailJobId));
      if (vigente) {
        resultado.push({ ...base, jobId: vigente.mailJobId, repetido: true });
        continue;
      }

      const { id } = await mailService.enqueue(
        {
          to: email,
          ...correoDeReporte({
            contacto: contacto.nombre,
            estudiante: nombreCompleto(reporte.estudiante),
            reporte: reporte.nombre,
          }),
          attachments: [
            {
              filename: reporte.filename,
              contentType: "application/pdf",
              referencia: { tipo: "reporte", datos: { tipo, dni: estudianteDni, cicloLectivoId: cicloId } },
            },
          ],
          // Cubre dos pedidos simultáneos; tras un fallo, la clave cambia y se puede reenviar.
          idempotencyKey: [
            "reporte", tipo, estudianteDni, cicloId ?? "-", contacto.id, email,
            Math.floor(ahora / VENTANA_REPETIDO_MS), anteriores.length,
          ].join(":"),
        },
        tx,
      );
      resultado.push({ ...base, jobId: id, repetido: false });
      nuevos.push({ contactoId: contacto.id, email, mailJobId: id });
    }

    if (nuevos.length > 0) {
      await tx.envioReporte.create({
        data: {
          usuarioId,
          estudianteDni,
          tipoReporte: tipo,
          cicloLectivoId: cicloId,
          destinatarios: { create: nuevos },
        },
      });
    }
    return resultado;
  });

  return { queued, skipped };
}
