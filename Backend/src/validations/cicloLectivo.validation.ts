import { z } from "zod";
import { fechaSchema } from "./common.validation";

/**
 * Esquemas de validación (Zod) para la entidad CicloLectivo.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 */
export const cicloLectivoCreateSchema = z.object({
  fechaIni: fechaSchema("La fecha de inicio"),
  fechaFin: fechaSchema("La fecha de fin"),
  // A lo sumo un ciclo es el actual: marcar uno desmarca a los demás.
  actual: z.boolean("El campo actual debe ser verdadero o falso"),
});

export const cicloLectivoUpdateSchema = cicloLectivoCreateSchema.partial();

export type CicloLectivoCreate = z.infer<typeof cicloLectivoCreateSchema>;
export type CicloLectivoUpdate = z.infer<typeof cicloLectivoUpdateSchema>;
