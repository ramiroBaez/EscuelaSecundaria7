import { z } from "zod";
import { fechaSchema } from "./common.validation";

/**
 * Esquemas de validación (Zod) para la entidad CicloLectivo.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 */
const cicloLectivoBaseSchema = z.object({
  fechaIni: fechaSchema("La fecha de inicio"),
  fechaFin: fechaSchema("La fecha de fin"),
  // A lo sumo un ciclo es el actual: marcar uno desmarca a los demás.
  actual: z.boolean("El campo actual debe ser verdadero o falso"),
});

const fechasEnOrden = (datos: { fechaIni?: string; fechaFin?: string }, ctx: z.RefinementCtx) => {
  if (datos.fechaIni && datos.fechaFin && datos.fechaFin < datos.fechaIni) {
    ctx.addIssue({
      code: "custom",
      path: ["fechaFin"],
      message: "La fecha de fin no puede ser anterior a la fecha de inicio",
    });
  }
};

export const cicloLectivoCreateSchema = cicloLectivoBaseSchema
  .extend({
    // Opcional: además de crear el ciclo, copiar las cursadas y horarios de uno anterior.
    copiarCursadasAnteriores: z.boolean("El campo copiarCursadasAnteriores debe ser verdadero o falso").optional(),
    // Sin indicarlo, se copia del ciclo inmediatamente anterior.
    cicloOrigenId: z
      .number("El cicloOrigenId debe ser un número")
      .int("El cicloOrigenId debe ser un número entero")
      .positive("El cicloOrigenId debe ser un número positivo")
      .optional(),
  })
  .superRefine(fechasEnOrden);

export const cicloLectivoUpdateSchema = cicloLectivoBaseSchema.partial().superRefine(fechasEnOrden);

export type CicloLectivoCreate = z.infer<typeof cicloLectivoCreateSchema>;
export type CicloLectivoUpdate = z.infer<typeof cicloLectivoUpdateSchema>;
