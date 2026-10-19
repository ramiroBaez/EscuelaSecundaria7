import { z } from "zod";
import { horaSchema } from "./common.validation";

/**
 * Esquemas de validación (Zod) para la entidad BloqueHorario.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 */
export const bloqueHorarioCreateSchema = z.object({
  cursadaId: z
    .number("El cursadaId debe ser un número")
    .int("El cursadaId debe ser un número entero")
    .positive("Debe ser un número positivo")
    .optional(),
  dia: z.enum(
    ["Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado"],
    "El día de la semana no es válido",
  ),
  horaIni: horaSchema("La hora de inicio"),
  horaFin: horaSchema("La hora de fin"),
});

export const bloqueHorarioUpdateSchema = bloqueHorarioCreateSchema.partial();

export type BloqueHorarioCreate = z.infer<typeof bloqueHorarioCreateSchema>;
export type BloqueHorarioUpdate = z.infer<typeof bloqueHorarioUpdateSchema>;
