import nodemailer from "nodemailer";
import {
  MailError,
  PermanentDeliveryError,
  ProviderAuthError,
  TransientProviderError,
} from "../../errors/mail.error";
import type { MailMessage, MailProvider, Remitente, SendResult } from "../../types/mail.types";

export interface ConfiguracionSmtp {
  host: string;
  port: number;
  dailyLimit: number;
  from: Remitente;
  timeoutMs: number;
}

/** SMTP local sin cifrado ni autenticación, para ver los correos en la UI de Mailpit. */
export class MailpitAdapter implements MailProvider {
  readonly name = "mailpit";
  readonly dailyLimit: number;
  private readonly transporte: ReturnType<typeof nodemailer.createTransport>;

  constructor(private readonly config: ConfiguracionSmtp) {
    this.dailyLimit = config.dailyLimit;
    this.transporte = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: false,
      ignoreTLS: true,
      connectionTimeout: config.timeoutMs,
      greetingTimeout: config.timeoutMs,
      socketTimeout: config.timeoutMs,
    });
  }

  async send(message: MailMessage): Promise<SendResult> {
    try {
      const info = await this.transporte.sendMail({
        from: { name: this.config.from.name, address: this.config.from.email },
        to: message.to,
        subject: message.subject,
        html: message.html ?? undefined,
        text: message.text ?? undefined,
        attachments: message.attachments?.map(({ filename, content, contentType }) => ({
          filename,
          content,
          contentType,
        })),
      });
      return { externalMessageId: info.messageId ?? null };
    } catch (error) {
      throw this.traducir(error);
    }
  }

  private traducir(error: unknown): MailError {
    const { code, responseCode, message } = error as {
      code?: string;
      responseCode?: number;
      message?: string;
    };
    const detalle = message ?? String(error);

    if (code === "EAUTH") return new ProviderAuthError(this.name, detalle);
    // En SMTP los 5xx son rechazos definitivos y los 4xx, temporales.
    if (responseCode !== undefined && responseCode >= 500) {
      return new PermanentDeliveryError(this.name, detalle);
    }
    return new TransientProviderError(this.name, detalle);
  }
}
