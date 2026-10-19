import { z } from "zod";
import { emailSchema, fechaSchema } from "./common.validation";

/**
 * Esquemas de validación (Zod) para la entidad Personal.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 * `email` es único en el schema.
 */
export const personalCreateSchema = z.object({
  activo: z.boolean("El campo activo debe ser verdadero o falso"),
  apellido: z.string("El apellido debe ser texto").trim().min(1, "El apellido es obligatorio"),
  cuil: z.string("El cuil debe ser texto").trim().min(1, "El cuil es obligatorio"),
  dni: z
    .number("El dni debe ser un número")
    .int("El dni debe ser un número entero")
    .positive("Debe ser un número positivo"),
  email: emailSchema,
  nombre: z.string("El nombre debe ser texto").trim().min(1, "El nombre es obligatorio"),
  telefono: z.string("El teléfono debe ser texto").trim().min(1, "El teléfono es obligatorio"),
  fechaIngreso: fechaSchema("La fecha de ingreso"),
});

export const personalUpdateSchema = personalCreateSchema.partial();

export type PersonalCreate = z.infer<typeof personalCreateSchema>;
export type PersonalUpdate = z.infer<typeof personalUpdateSchema>;
