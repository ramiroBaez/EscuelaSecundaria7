import { z } from "zod";
import { emailSchema } from "./common.validation";

export const enqueueMailSchema = z
  .object({
    to: emailSchema,
    subject: z.string("El asunto debe ser texto").trim().min(1, "El asunto es obligatorio").max(255),
    html: z.string("El HTML debe ser texto").min(1).optional(),
    text: z.string("El texto debe ser texto").min(1).optional(),
    /** Repetirla devuelve el job ya encolado en lugar de crear otro. */
    idempotencyKey: z.string("La clave de idempotencia debe ser texto").min(1).max(200).optional(),
  })
  .refine((datos) => datos.html !== undefined || datos.text !== undefined, {
    error: "El correo necesita html o text",
    path: ["html"],
  });

export type EnqueueMailInput = z.input<typeof enqueueMailSchema>;
