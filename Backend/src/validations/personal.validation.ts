import { z } from "zod";
import { emailSchema, fechaSchema } from "./common.validation";
import { contraseniaSchema } from "./usuario.validation";

/**
 * Esquemas de validación (Zod) para la entidad Personal.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 * `email` es único en el schema.
 */
const personalBaseSchema = z.object({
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

/**
 * Alta de personal. Si trae `usuario`, se crea también su cuenta en la misma
 * transacción (un Usuario sin roles viola la multiplicidad `1..*`, así que los
 * roles son obligatorios). Exige además el permiso de crear usuarios.
 */
export const personalCreateSchema = personalBaseSchema.extend({
  usuario: z
    .object({
      contrasenia: contraseniaSchema,
      rolIds: z
        .array(
          z
            .number("Cada rolId debe ser un número")
            .int("Cada rolId debe ser un número entero")
            .positive("Cada rolId debe ser un número positivo"),
        )
        .min(1, "Debe indicar al menos un rol"),
    })
    .optional(),
});

/** La edición no toca la cuenta: eso va por `PUT /api/usuarios/:id`. */
export const personalUpdateSchema = personalBaseSchema.partial();

export type PersonalCreate = z.infer<typeof personalCreateSchema>;
export type PersonalUpdate = z.infer<typeof personalUpdateSchema>;
