import { z } from "zod";

const entero = (campo: string) =>
  z
    .number(`${campo} debe ser un número`)
    .int(`${campo} debe ser un número entero`)
    .positive(`${campo} debe ser un número positivo`)
    .max(2147483647, `${campo} es demasiado grande`);

export const tipoReporteSchema = z.enum(["boletin", "regular", "analitico"], {
  error: "El tipo debe ser boletin, regular o analitico",
});

export const envioReporteSchema = z.strictObject({
  estudianteDni: entero("El estudianteDni"),
  tipo: tipoReporteSchema,
  /** Solo para el boletín; sin él se usa el ciclo actual. */
  cicloLectivoId: entero("El cicloLectivoId").optional(),
  /** Sin indicarlo se envía a todos los contactos activos. */
  contactIds: z.array(entero("Cada contactId")).min(1, "Elegí al menos un contacto").max(20).optional(),
});

/** Datos de la referencia que se guarda en el job. */
export const referenciaDeReporteSchema = z.object({
  tipo: tipoReporteSchema,
  dni: z.number(),
  cicloLectivoId: z.number().nullable(),
});

export type TipoReporte = z.infer<typeof tipoReporteSchema>;
export type EnvioReporteInput = z.infer<typeof envioReporteSchema>;
