import { z } from "zod";
import { env } from "../config/env";
import { emailSchema } from "./common.validation";

const archivo = {
  filename: z.string("El nombre del adjunto debe ser texto").trim().min(1, "El adjunto necesita un nombre"),
  contentType: z.string("El tipo del adjunto debe ser texto").min(1, "El adjunto necesita un tipo"),
};

const adjuntoSchema = z.union([
  z.strictObject({ ...archivo, content: z.instanceof(Buffer) }),
  z.strictObject({
    ...archivo,
    referencia: z.strictObject({
      tipo: z.string().min(1),
      datos: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
    }),
  }),
]);

export const enqueueMailSchema = z
  .object({
    to: emailSchema,
    subject: z.string("El asunto debe ser texto").trim().min(1, "El asunto es obligatorio").max(255),
    html: z.string("El HTML debe ser texto").min(1).optional(),
    text: z.string("El texto debe ser texto").min(1).optional(),
    /** Repetirla devuelve el job ya encolado en lugar de crear otro. */
    idempotencyKey: z.string("La clave de idempotencia debe ser texto").min(1).max(200).optional(),
    attachments: z.array(adjuntoSchema).max(10, "Demasiados adjuntos").optional(),
    priority: z.number().int().min(0).max(100).default(0),
    /** Pasado este momento el correo ya no se envía. */
    expiresAt: z.date().optional(),
    /** El cuerpo lleva secretos (p. ej. un enlace con token): se guarda cifrado y se borra al terminar. */
    sensitive: z.boolean().default(false),
  })
  .refine(
    (datos) =>
      (datos.attachments ?? []).reduce((total, a) => total + ("content" in a ? a.content.length : 0), 0) <=
      env.MAIL_MAX_ATTACHMENT_BYTES,
    { error: "Los adjuntos superan el tamaño máximo", path: ["attachments"] },
  )
  .refine((datos) => datos.html !== undefined || datos.text !== undefined, {
    error: "El correo necesita html o text",
    path: ["html"],
  });

export type EnqueueMailInput = z.input<typeof enqueueMailSchema>;
