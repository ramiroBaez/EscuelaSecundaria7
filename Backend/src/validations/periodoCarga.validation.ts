import { z } from "zod";
import { fechaSchema } from "./common.validation";

/**
 * Esquemas de validación (Zod) para la entidad PeriodoCarga.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 */
const periodoCargaBaseSchema = z.object({
  descripcion: z.string("La descripción debe ser texto").trim().min(1, "La descripción es obligatoria"),
  fechaIni: fechaSchema("La fecha de inicio"),
  fechaFin: fechaSchema("La fecha de fin"),
  tipo: z.enum(
    ["Numerica", "Valorativa", "Intensificacion"],
    "El tipo de calificación no es válido",
  ),
  cicloLectivoId: z
    .number("El cicloLectivoId debe ser un número")
    .int("El cicloLectivoId debe ser un número entero")
    .positive("Debe ser un número positivo"),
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

export const periodoCargaCreateSchema = periodoCargaBaseSchema.superRefine(fechasEnOrden);

export const periodoCargaUpdateSchema = periodoCargaBaseSchema.partial().superRefine(fechasEnOrden);

export type PeriodoCargaCreate = z.infer<typeof periodoCargaCreateSchema>;
export type PeriodoCargaUpdate = z.infer<typeof periodoCargaUpdateSchema>;
