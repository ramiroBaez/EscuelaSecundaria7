import type { NombreProveedor } from "../config/env";

export interface MailMessage {
  to: string;
  subject: string;
  html?: string | null;
  text?: string | null;
  /** UUID estable por job: se manda al proveedor para que no duplique un reintento. */
  idempotencyKey: string;
}

export interface SendResult {
  /** Id que asignó el proveedor; `null` si no lo informó. */
  externalMessageId: string | null;
}

/** Contrato común de los adaptadores. `send` solo lanza errores de `errors/mail.error.ts`. */
export interface MailProvider {
  readonly name: NombreProveedor;
  readonly dailyLimit: number;
  send(message: MailMessage): Promise<SendResult>;
}

export interface Remitente {
  email: string;
  name: string;
}
