import type { NombreProveedor } from "../config/env";

/** Cuanto mayor, antes sale de la cola. */
export const PRIORIDAD = { normal: 0, alta: 10 } as const;

export interface MailAttachment {
  filename: string;
  contentType: string;
  content: Buffer;
}

/** Cómo se guarda un adjunto en la cola: su contenido, o cómo generarlo al enviar. */
export type AdjuntoEncolado = { filename: string; contentType: string } & (
  | { contenido: string }
  | { referencia: { tipo: string; datos: Record<string, string | number | boolean | null> } }
);

/** Genera el archivo de una referencia. `fecha` es la del pedido: el archivo sale igual en cada reintento. */
export type GeneradorDeAdjunto = (datos: unknown, fecha: Date) => Promise<Buffer>;

export interface MailMessage {
  to: string;
  subject: string;
  html?: string | null;
  text?: string | null;
  attachments?: MailAttachment[];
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
