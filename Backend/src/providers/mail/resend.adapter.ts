import { QuotaExceededError } from "../../errors/mail.error";
import type { MailMessage, MailProvider, SendResult } from "../../types/mail.types";
import { proximaMedianocheUtc } from "../../utils/mailFechas";
import type { ConfiguracionApi } from "./brevo.adapter";
import { errorPorEstado, leerEspera, postJson } from "./http";

const URL_RESEND = "https://api.resend.com/emails";
const ESPERA_POR_RITMO_MS = 60_000;
/** Los 429 de Resend que son de cuota y no de pedidos por segundo. */
const ERRORES_DE_CUOTA = ["daily_quota_exceeded", "monthly_quota_exceeded"];

export class ResendAdapter implements MailProvider {
  readonly name = "resend";
  readonly dailyLimit: number;

  constructor(private readonly config: ConfiguracionApi) {
    this.dailyLimit = config.dailyLimit;
  }

  async send(message: MailMessage): Promise<SendResult> {
    const { from } = this.config;
    const { status, ok, headers, body } = await postJson(this.name, URL_RESEND, {
      headers: {
        authorization: `Bearer ${this.config.apiKey}`,
        "idempotency-key": message.idempotencyKey,
      },
      timeoutMs: this.config.timeoutMs,
      body: {
        from: `${from.name} <${from.email}>`,
        to: [message.to],
        subject: message.subject,
        html: message.html ?? undefined,
        text: message.text ?? undefined,
        attachments: message.attachments?.map((a) => ({
          filename: a.filename,
          content: a.content.toString("base64"),
          content_type: a.contentType,
        })),
      },
    });

    if (ok) {
      return { externalMessageId: typeof body.id === "string" ? body.id : null };
    }

    const nombre = String(body.name ?? "");
    const detalle = `${nombre} ${String(body.message ?? "")}`.trim();

    if (status === 429) {
      const ahora = new Date();
      const porDefecto = ERRORES_DE_CUOTA.includes(nombre)
        ? proximaMedianocheUtc(ahora)
        : new Date(ahora.getTime() + ESPERA_POR_RITMO_MS);
      const hasta = leerEspera(headers.get("retry-after"), ahora) ?? porDefecto;
      throw new QuotaExceededError(this.name, detalle, hasta);
    }
    throw errorPorEstado(this.name, status, detalle);
  }
}
