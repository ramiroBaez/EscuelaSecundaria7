import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { env } from "../config/env";

// Clave propia para los cuerpos de correo, derivada del secreto de la aplicación.
const clave = Buffer.from(hkdfSync("sha256", env.JWT_SECRET, "", "cuerpo-de-correo", 32));

/** AES-256-GCM. Devuelve `iv.etiqueta.cifrado` en base64. */
export function cifrar(texto: string): string {
  const iv = randomBytes(12);
  const cifrador = createCipheriv("aes-256-gcm", clave, iv);
  const cifrado = Buffer.concat([cifrador.update(texto, "utf8"), cifrador.final()]);
  return [iv, cifrador.getAuthTag(), cifrado].map((parte) => parte.toString("base64")).join(".");
}

/** Lanza si el texto fue alterado o se cifró con otro secreto. */
export function descifrar(valor: string): string {
  const [iv, etiqueta, cifrado] = valor.split(".").map((parte) => Buffer.from(parte, "base64"));
  const descifrador = createDecipheriv("aes-256-gcm", clave, iv, { authTagLength: 16 });
  descifrador.setAuthTag(etiqueta);
  return Buffer.concat([descifrador.update(cifrado), descifrador.final()]).toString("utf8");
}
