import { QuotaExceededError, TransientProviderError } from "../../errors/mail.error";
import type { MailMessage, MailProvider, Remitente, SendResult } from "../../types/mail.types";
import { proximaMedianocheUtc } from "../../utils/mailFechas";
import { errorPorEstado, leerEspera, postJson } from "./http";

const URL_BREVO = "https://api.brevo.com/v3/smtp/email";
/** Espera ante un 429 de ritmo que no informa cuándo volver. */
const ESPERA_POR_RITMO_MS = 60_000;

export interface ConfiguracionApi {
  apiKey: string;
  dailyLimit: number;
  from: Remitente;
  timeoutMs: number;
}

export class BrevoAdapter implements MailProvider {
  readonly name = "brevo";
  readonly dailyLimit: number;

  constructor(private readonly config: ConfiguracionApi) {
    this.dailyLimit = config.dailyLimit;
  }

  async send(message: MailMessage): Promise<SendResult> {
    const { status, ok, headers, body } = await postJson(this.name, URL_BREVO, {
      headers: { "api-key": this.config.apiKey },
      timeoutMs: this.config.timeoutMs,
      body: {
        sender: this.config.from,
        to: [{ email: message.to }],
        subject: message.subject,
        htmlContent: message.html ?? undefined,
        textContent: message.text ?? undefined,
        attachment: message.attachments?.map((a) => ({ name: a.filename, content: a.content.toString("base64") })),
        headers: { idempotencyKey: message.idempotencyKey },
      },
    });

    if (ok) {
      return { externalMessageId: typeof body.messageId === "string" ? body.messageId : null };
    }

    const codigo = String(body.code ?? "");
    const detalle = `${codigo} ${String(body.message ?? "")}`.trim();
    const ahora = new Date();

    if (status === 402 || codigo === "not_enough_credits") {
      const hasta = leerEspera(headers.get("retry-after"), ahora) ?? proximaMedianocheUtc(ahora);
      throw new QuotaExceededError(this.name, detalle, hasta);
    }
    if (status === 429) {
      const hasta =
        leerEspera(headers.get("retry-after") ?? headers.get("x-sib-ratelimit-reset"), ahora) ??
        new Date(ahora.getTime() + ESPERA_POR_RITMO_MS);
      throw new QuotaExceededError(this.name, detalle, hasta);
    }
    // La clave ya se usó: no hay confirmación de que aquel intento haya salido, así que no se
    // da por enviado.
    if (codigo === "duplicate_parameter" || codigo === "duplicate_request") {
      throw new TransientProviderError(this.name, detalle);
    }
    throw errorPorEstado(this.name, status, detalle);
  }
}
