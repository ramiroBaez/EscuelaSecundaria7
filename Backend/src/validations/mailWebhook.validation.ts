import { z } from "zod";

// Los proveedores mandan muchos más campos: solo se valida lo que se usa.

export const eventoResendSchema = z.looseObject({
  type: z.string("El evento no tiene tipo"),
});

export const datosDestinatarioResendSchema = z.looseObject({
  to: z.union([z.array(z.string()), z.string().transform((email) => [email])]),
  bounce: z.looseObject({ type: z.string().optional() }).optional(),
});

export const eventoBrevoSchema = z.looseObject({
  event: z.string("El evento no tiene tipo"),
  email: z.string().optional(),
});
