import { prisma } from "../config/prisma";
import type { MailJob, Prisma } from "../generated/prisma/client";

/**
 * Toma un lote de jobs vencidos y los marca como propios. `FOR UPDATE SKIP LOCKED` hace que
 * dos instancias nunca reciban el mismo job. El intento se cuenta al reclamar, así un job
 * que tumba el proceso no se reintenta para siempre.
 */
export async function reclamarLote(workerId: string, cantidad: number): Promise<MailJob[]> {
  const jobs = await prisma.$queryRaw<MailJob[]>`
    UPDATE "MailJob"
    SET "status" = 'PROCESSING', "lockedAt" = now(), "lockedBy" = ${workerId},
        "attempts" = "attempts" + 1, "updatedAt" = now()
    WHERE "id" IN (
      SELECT "id" FROM "MailJob"
      WHERE "status" = 'PENDING' AND "nextAttemptAt" <= now()
      ORDER BY "priority" DESC, "nextAttemptAt", "id"
      LIMIT ${cantidad}
      FOR UPDATE SKIP LOCKED
    )
    RETURNING *`;

  // `RETURNING` no garantiza el orden de la subconsulta.
  return jobs.sort(
    (a, b) => b.priority - a.priority || a.nextAttemptAt.getTime() - b.nextAttemptAt.getTime() || a.id - b.id,
  );
}

/** Libera los jobs que quedaron en `PROCESSING` porque su worker se cayó. */
export async function recuperarColgados(minutos: number): Promise<number> {
  // Los que se dan por fallidos pierden el cuerpo cifrado y el contenido de los adjuntos.
  return prisma.$executeRaw`
    UPDATE "MailJob"
    SET "status" = CASE WHEN "attempts" >= "maxAttempts"
                        THEN 'FAILED'::"MailJobStatus" ELSE 'PENDING'::"MailJobStatus" END,
        "html" = CASE WHEN "sensitive" AND "attempts" >= "maxAttempts" THEN NULL ELSE "html" END,
        "text" = CASE WHEN "sensitive" AND "attempts" >= "maxAttempts" THEN NULL ELSE "text" END,
        "attachments" = CASE WHEN "attempts" >= "maxAttempts" AND "attachments"::text LIKE '%"contenido"%'
                             THEN NULL ELSE "attachments" END,
        "lockedAt" = NULL, "lockedBy" = NULL,
        "lastError" = 'El envío quedó colgado y se recuperó', "updatedAt" = now()
    WHERE "status" = 'PROCESSING' AND "lockedAt" < now() - make_interval(mins => ${minutos}::int)`;
}

/** Renueva el bloqueo antes de enviar. `false` si el job ya no es de este worker. */
export async function renovarBloqueo(id: number, workerId: string): Promise<boolean> {
  const { count } = await prisma.mailJob.updateMany({
    where: { id, lockedBy: workerId, status: "PROCESSING" },
    data: { lockedAt: new Date() },
  });
  return count === 1;
}

/** Escribe el resultado y suelta el job, solo si sigue siendo de este worker. */
export async function cerrarJob(
  id: number,
  workerId: string,
  datos: Prisma.MailJobUpdateManyMutationInput,
): Promise<void> {
  await prisma.mailJob.updateMany({
    where: { id, lockedBy: workerId, status: "PROCESSING" },
    data: { ...datos, lockedAt: null, lockedBy: null },
  });
}

/** Devuelve a la cola un job reclamado que no se llegó a intentar. */
export async function soltarJob(id: number, workerId: string): Promise<void> {
  await cerrarJob(id, workerId, { status: "PENDING", attempts: { decrement: 1 } });
}
