import { z } from "zod";

/**
 * Validación de parámetros de URL que contienen :id
 * (rutas GET /:id, PUT /:id, DELETE /:id).
 *
 * Se centraliza acá para no repetirlo en cada archivo de validación.
 */
export const idParamSchema = z.object({
  id: z.coerce
    .number()
    .int("El id debe ser un número entero")
    .positive("El id debe ser un número positivo")
    // Int de Postgres (32 bits): un id mayor haría fallar la consulta con un 500.
    .max(2147483647, "El id es demasiado grande"),
});

export type IdParam = z.infer<typeof idParamSchema>;

// ─── Campos reutilizables ───────────────────────────────────────────────────

/** Fecha de calendario en formato ISO (AAAA-MM-DD). `campo` arma el mensaje: "La fecha de inicio". */
export const fechaSchema = (campo: string) =>
  z.iso.date(`${campo} debe tener el formato AAAA-MM-DD`);

/** Hora del día en formato HH:mm (sin segundos). */
export const horaSchema = (campo: string) =>
  z.iso.time({ precision: -1, error: `${campo} debe tener el formato HH:mm` });

/** Email normalizado a minúsculas: así "Ana@x.com" y "ana@x.com" son la misma cuenta. */
export const emailSchema = z.email("El email no tiene un formato válido").toLowerCase();

/** Nivel (año) de un curso o una materia: de 1 a 6. */
export const nivelSchema = z
  .number("El nivel debe ser un número")
  .int("El nivel debe ser un número entero")
  .min(1, "El nivel debe ser entre 1 y 6")
  .max(6, "El nivel debe ser entre 1 y 6");

/** Query de "mis cursadas" / "mis cursos": la persona sale del token, nunca de la query. */
export const misRecursosQuerySchema = z.strictObject({
  cicloLectivoId: z.coerce
    .number("El cicloLectivoId debe ser un número")
    .int("El cicloLectivoId debe ser un número entero")
    .positive("El cicloLectivoId debe ser un número positivo")
    .optional(),
});
