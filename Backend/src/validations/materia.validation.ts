import { z } from "zod";
import { nivelSchema } from "./common.validation";

/**
 * Esquemas de validación (Zod) para la entidad Materia.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 * Si una materia se dicta como curricular o extracurricular lo define cada
 * Cursada (`tipo`), no la Materia.
 */
export const materiaCreateSchema = z.object({
  nombre: z.string("El nombre debe ser texto").trim().min(1, "El nombre es obligatorio"),
  nivel: nivelSchema,
  activo: z.boolean("El campo activo debe ser verdadero o falso"),
});

export const materiaUpdateSchema = materiaCreateSchema.partial();

/**
 * Filtros opcionales para GET /api/materias (query string).
 * Los valores llegan como texto, por eso se coercionan:
 *   ?nivel=1&activo=true
 */
export const materiaQuerySchema = z.object({
  nivel: z.coerce
    .number()
    .int("El nivel debe ser un número entero")
    .min(1, "El nivel debe ser entre 1 y 6")
    .max(6, "El nivel debe ser entre 1 y 6")
    .optional(),
  activo: z.stringbool().optional(),
});

export type MateriaCreate = z.infer<typeof materiaCreateSchema>;
export type MateriaUpdate = z.infer<typeof materiaUpdateSchema>;
export type MateriaQuery = z.infer<typeof materiaQuerySchema>;
