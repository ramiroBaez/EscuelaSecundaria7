import { z } from "zod";
import { emailSchema, fechaSchema } from "./common.validation";
import { domicilioCreateSchema } from "./domicilio.validation";
import { contactoDeEstudianteSchema } from "./contactoEmergencia.validation";

/**
 * Esquemas de validación (Zod) para la entidad Estudiante.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 */
const estudianteBaseSchema = z.object({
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
  folio: z
    .number("El folio debe ser un número")
    .int("El folio debe ser un número entero")
    .nonnegative("No puede ser un número negativo"),
  libro: z
    .number("El libro debe ser un número")
    .int("El libro debe ser un número entero")
    .nonnegative("No puede ser un número negativo"),
  estado: z.enum(
    ["Regular", "Libre", "Desertor", "Egresado"],
    "El estado del estudiante no es válido",
  ),
  fechaNacimiento: fechaSchema("La fecha de nacimiento"),
  nacionalidad: z.string("La nacionalidad debe ser texto").trim().min(1, "La nacionalidad es obligatoria"),
  edad: z
    .number("La edad debe ser un número")
    .int("La edad debe ser un número entero")
    .nonnegative("No puede ser un número negativo"),
});

const contactosSchema = z
  .array(contactoDeEstudianteSchema, "Los contactos de emergencia deben ser una lista")
  .min(1, "Debe cargar al menos un contacto de emergencia");

export const estudianteCreateSchema = estudianteBaseSchema.extend({
  // Si ya existe un domicilio con la misma calle y número (p. ej. el de un
  // hermano) se reutiliza en vez de duplicarlo.
  domicilio: domicilioCreateSchema,
  // Multiplicidad 1..* del dominio: todo estudiante tiene al menos un contacto.
  contactosEmergencia: contactosSchema,
});

export const estudianteUpdateSchema = estudianteBaseSchema.partial().extend({
  domicilio: domicilioCreateSchema.optional(),
  // Si se envía, reemplaza a los contactos activos actuales (se dan de baja).
  contactosEmergencia: contactosSchema.optional(),
});

export type EstudianteCreate = z.infer<typeof estudianteCreateSchema>;
export type EstudianteUpdate = z.infer<typeof estudianteUpdateSchema>;
