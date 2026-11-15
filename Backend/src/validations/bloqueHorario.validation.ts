import { z } from "zod";
import { horaSchema } from "./common.validation";

/**
 * Esquemas de validación (Zod) para la entidad BloqueHorario.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 */
const bloqueHorarioBaseSchema = z.object({
  cursadaId: z
    .number("El cursadaId debe ser un número")
    .int("El cursadaId debe ser un número entero")
    .positive("Debe ser un número positivo")
    .nullable()
    .optional(),
  dia: z.enum(
    ["Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado"],
    "El día de la semana no es válido",
  ),
  horaIni: horaSchema("La hora de inicio"),
  horaFin: horaSchema("La hora de fin"),
});

// Las horas son 'HH:mm', así que se comparan como texto.
const horasEnOrden = (datos: { horaIni?: string; horaFin?: string }, ctx: z.RefinementCtx) => {
  if (datos.horaIni && datos.horaFin && datos.horaFin <= datos.horaIni) {
    ctx.addIssue({
      code: "custom",
      path: ["horaFin"],
      message: "La hora de fin debe ser posterior a la hora de inicio",
    });
  }
};

export const bloqueHorarioCreateSchema = bloqueHorarioBaseSchema.superRefine(horasEnOrden);

export const bloqueHorarioUpdateSchema = bloqueHorarioBaseSchema.partial().superRefine(horasEnOrden);

export type BloqueHorarioCreate = z.infer<typeof bloqueHorarioCreateSchema>;
export type BloqueHorarioUpdate = z.infer<typeof bloqueHorarioUpdateSchema>;
