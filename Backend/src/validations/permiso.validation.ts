import { z } from "zod";

/**
 * Esquemas de validación (Zod) para la entidad Permiso.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 * `codigo` y `descripcion` son únicos en el schema.
 */
export const permisoCreateSchema = z.object({
  codigo: z
    .string("El código debe ser texto")
    .trim()
    .regex(/^p\d+$/, "El código debe tener el formato p1, p2, ..."),
  descripcion: z.string("La descripción debe ser texto").trim().min(1, "La descripción es obligatoria"),
});

// `codigo` NO se puede editar: es la clave que usa `authorize()` y la que referencia
// la base. Con .strict(), mandarlo da 400 en vez de ignorarse en silencio.
export const permisoUpdateSchema = permisoCreateSchema.omit({ codigo: true }).partial().strict();

export type PermisoCreate = z.infer<typeof permisoCreateSchema>;
export type PermisoUpdate = z.infer<typeof permisoUpdateSchema>;
