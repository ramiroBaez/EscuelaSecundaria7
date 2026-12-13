/**
 * Errores de dominio del envío de correo. Cada adaptador traduce las respuestas de su
 * proveedor a una de estas clases, y el router decide qué hacer según cuál sea.
 *
 * No heredan de `AppError`: no viajan a una respuesta HTTP, los consume el worker.
 */
export class MailError extends Error {
  constructor(
    public readonly provider: string,
    mensaje: string,
  ) {
    super(`${provider}: ${mensaje}`);
    this.name = new.target.name;
  }
}

/** Cuota o límite de ritmo alcanzado. `retryAfter` es el momento desde el que se puede volver. */
export class QuotaExceededError extends MailError {
  constructor(
    provider: string,
    mensaje: string,
    public readonly retryAfter: Date,
  ) {
    super(provider, mensaje);
  }
}

/** HTTP 5xx, timeout o error de red: otro proveedor (o un reintento) puede lograrlo. */
export class TransientProviderError extends MailError {}

/** El proveedor rechazó el mensaje o el destinatario: ni se reintenta ni se rota. */
export class PermanentDeliveryError extends MailError {}

/** Credenciales inválidas o cuenta no habilitada: el proveedor queda degradado. */
export class ProviderAuthError extends MailError {}
