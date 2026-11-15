import { z } from "zod";
import { fechaSchema } from "./common.validation";

/**
 * Esquemas de validación (Zod) para la entidad InscripcionMesa.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 * `nota` es opcional (nullable en el schema).
 */
export const inscripcionMesaCreateSchema = z.object({
  mesaId: z
    .number("El mesaId debe ser un número")
    .int("El mesaId debe ser un número entero")
    .positive("Debe ser un número positivo"),
  estudianteDni: z
    .number("El estudianteDni debe ser un número")
    .int("El estudianteDni debe ser un número entero")
    .positive("Debe ser un número positivo"),
  fechaInscripcion: fechaSchema("La fecha de inscripción"),
  nota: z
    .number("La nota debe ser un número")
    .int("La nota debe ser un número entero")
    .nonnegative("No puede ser un número negativo")
    .max(10, "La nota no puede ser mayor a 10")
    .nullable()
    .optional(),
  asistio: z.boolean("El campo asistió debe ser verdadero o falso"),
});

export const inscripcionMesaUpdateSchema = inscripcionMesaCreateSchema.partial();

export type InscripcionMesaCreate = z.infer<typeof inscripcionMesaCreateSchema>;
export type InscripcionMesaUpdate = z.infer<typeof inscripcionMesaUpdateSchema>;
