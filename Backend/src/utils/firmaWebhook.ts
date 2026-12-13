import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const TOLERANCIA_SEGUNDOS = 5 * 60;

export interface EncabezadosSvix {
  id?: string;
  timestamp?: string;
  signature?: string;
}

/** Firma `v1` de Svix: HMAC-SHA256 en base64 de `id.timestamp.cuerpo`. */
export function firmarSvix(id: string, timestamp: string, cuerpo: Buffer, secreto: string): string {
  const clave = Buffer.from(secreto.replace(/^whsec_/, ""), "base64");
  return createHmac("sha256", clave).update(`${id}.${timestamp}.`).update(cuerpo).digest("base64");
}

/** Verifica un webhook firmado con Svix (Resend) contra el cuerpo crudo recibido. */
export function firmaSvixValida(
  { id, timestamp, signature }: EncabezadosSvix,
  cuerpo: Buffer,
  secreto: string,
  ahora: Date = new Date(),
): boolean {
  if (!id || !timestamp || !signature) return false;

  // La ventana de tiempo impide reenviar más tarde una petición capturada.
  const desfase = Math.abs(ahora.getTime() / 1000 - Number(timestamp));
  if (!(desfase <= TOLERANCIA_SEGUNDOS)) return false;

  const esperada = Buffer.from(firmarSvix(id, timestamp, cuerpo, secreto));

  // El header puede traer varias firmas ("v1,aaa v1,bbb") mientras se rota el secreto.
  return signature.split(" ").some((parte) => {
    const [version, valor] = parte.split(",");
    const recibida = Buffer.from(valor ?? "");
    return version === "v1" && recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
  });
}

/** Comparación de secretos en tiempo constante (se comparan sus hashes, de igual largo). */
export function tokenValido(recibido: string | undefined, esperado: string): boolean {
  if (!recibido || !esperado) return false;
  const hash = (texto: string) => createHash("sha256").update(texto).digest();
  return timingSafeEqual(hash(recibido), hash(esperado));
}
