import type { MailSuppressionReason, Prisma } from "../generated/prisma/client";
import {
  datosDestinatarioResendSchema,
  eventoBrevoSchema,
  eventoResendSchema,
} from "../validations/mailWebhook.validation";
import { suprimir } from "./mailSuppression.service";

const MOTIVOS_RESEND: Record<string, MailSuppressionReason> = {
  "email.bounced": "HARD_BOUNCE",
  "email.complained": "SPAM_COMPLAINT",
};

const MOTIVOS_BREVO: Record<string, MailSuppressionReason> = {
  hard_bounce: "HARD_BOUNCE",
  spam: "SPAM_COMPLAINT",
};

/** Los eventos que no suprimen a nadie se aceptan y se ignoran. */
export async function procesarEventoResend(cuerpo: unknown): Promise<void> {
  const evento = eventoResendSchema.parse(cuerpo);
  const motivo = MOTIVOS_RESEND[evento.type];
  if (!motivo) return;

  const { to, bounce } = datosDestinatarioResendSchema.parse(evento.data);
  // Un rebote pasajero (casilla llena, etc.) no justifica dejar de enviarle.
  if (motivo === "HARD_BOUNCE" && bounce?.type?.toLowerCase() === "transient") return;

  for (const email of to) {
    await suprimir({
      email,
      reason: motivo,
      sourceProvider: "resend",
      rawEvent: evento as Prisma.InputJsonValue,
    });
  }
}

export async function procesarEventoBrevo(cuerpo: unknown): Promise<void> {
  const evento = eventoBrevoSchema.parse(cuerpo);
  const motivo = MOTIVOS_BREVO[evento.event];
  if (!motivo || !evento.email) return;

  await suprimir({
    email: evento.email,
    reason: motivo,
    sourceProvider: "brevo",
    rawEvent: evento as Prisma.InputJsonValue,
  });
}
