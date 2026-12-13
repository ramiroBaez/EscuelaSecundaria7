import { env, type NombreProveedor } from "../../config/env";
import type { MailProvider } from "../../types/mail.types";
import { BrevoAdapter } from "./brevo.adapter";
import { MailpitAdapter } from "./mailpit.adapter";
import { ResendAdapter } from "./resend.adapter";

/** Los proveedores de `MAIL_PROVIDERS_ORDER`, en orden de prioridad. */
export function crearProveedores(): MailProvider[] {
  const from = { email: env.MAIL_FROM_EMAIL, name: env.MAIL_FROM_NAME };
  const timeoutMs = env.MAIL_TIMEOUT_MS;

  const fabricas: Record<NombreProveedor, () => MailProvider> = {
    brevo: () =>
      new BrevoAdapter({
        apiKey: env.MAIL_BREVO_API_KEY,
        dailyLimit: env.MAIL_BREVO_DAILY_LIMIT,
        from,
        timeoutMs,
      }),
    resend: () =>
      new ResendAdapter({
        apiKey: env.MAIL_RESEND_API_KEY,
        dailyLimit: env.MAIL_RESEND_DAILY_LIMIT,
        from,
        timeoutMs,
      }),
    mailpit: () =>
      new MailpitAdapter({
        host: env.MAIL_SMTP_HOST,
        port: env.MAIL_SMTP_PORT,
        dailyLimit: env.MAIL_MAILPIT_DAILY_LIMIT,
        from,
        timeoutMs,
      }),
  };

  return env.MAIL_PROVIDERS_ORDER.map((nombre) => fabricas[nombre]());
}
