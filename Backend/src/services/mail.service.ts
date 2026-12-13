import { env } from "../config/env";
import { prisma } from "../config/prisma";
import type { MailJobStatus } from "../generated/prisma/client";
import { enqueueMailSchema, type EnqueueMailInput } from "../validations/mail.validation";
import { estaSuprimido } from "./mailSuppression.service";

/** `prisma` o el `tx` de una `$transaction` del llamador. */
type ClienteCorreo = Pick<typeof prisma, "mailJob" | "mailSuppression">;

export interface CorreoEncolado {
  id: number;
  status: MailJobStatus;
}

/**
 * Encola un correo. El envío lo hace después el worker, así que esta función no habla con
 * ningún proveedor. Pasando `tx`, el correo se encola solo si la transacción confirma.
 *
 * @example
 *   await mailService.enqueue(
 *     { to: "persona@ejemplo.com", subject: "Aviso", html: "<p>Hola</p>", idempotencyKey: "aviso-42" },
 *     tx,
 *   );
 */
async function enqueue(correo: EnqueueMailInput, db: ClienteCorreo = prisma): Promise<CorreoEncolado> {
  const datos = enqueueMailSchema.parse(correo);
  const suprimido = await estaSuprimido(datos.to, db);

  // `skipDuplicates` en vez de capturar el P2002: un error abortaría la transacción del llamador.
  const [creado] = await db.mailJob.createManyAndReturn({
    data: [
      {
        ...datos,
        status: suprimido ? "SUPPRESSED" : "PENDING",
        maxAttempts: env.MAIL_MAX_ATTEMPTS,
      },
    ],
    skipDuplicates: true,
    select: { id: true, status: true },
  });
  if (creado) return creado;

  // No se creó nada: la única restricción que puede chocar es la clave de idempotencia.
  return db.mailJob.findUniqueOrThrow({
    where: { idempotencyKey: datos.idempotencyKey },
    select: { id: true, status: true },
  });
}

export const mailService = { enqueue };
