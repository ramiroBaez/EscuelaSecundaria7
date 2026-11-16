import { z } from "zod";
import { fechaSchema } from "./common.validation";
import { NOTA_MAXIMA, NOTA_MINIMA } from "../constants/reglasAcademicas";

/** Nota final: entero de 1 a 10. */
const notaFinalValorSchema = z
  .number("La nota final debe ser un número")
  .int("La nota final debe ser un número entero")
  .min(NOTA_MINIMA, `La nota final debe estar entre ${NOTA_MINIMA} y ${NOTA_MAXIMA}`)
  .max(NOTA_MAXIMA, `La nota final debe estar entre ${NOTA_MINIMA} y ${NOTA_MAXIMA}`);

/**
 * Esquemas de validación (Zod) para la entidad Inscripcion.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 * `cursadaIntensificacionId` es opcional. El estado y la nota final no se piden al crear:
 * toda inscripción nace Regular y sin nota.
 */
export const inscripcionCreateSchema = z.object({
  estudianteDni: z
    .number("El estudianteDni debe ser un número")
    .int("El estudianteDni debe ser un número entero")
    .positive("Debe ser un número positivo"),
  cursadaId: z
    .number("El cursadaId debe ser un número")
    .int("El cursadaId debe ser un número entero")
    .positive("Debe ser un número positivo"),
  tipo: z.enum(
    ["Normal", "Recupera", "Intensifica", "Oyente"],
    "El tipo de inscripción no es válido",
  ),
  cursadaIntensificacionId: z
    .number("El cursadaIntensificacionId debe ser un número")
    .int("El cursadaIntensificacionId debe ser un número entero")
    .positive("Debe ser un número positivo")
    .nullable()
    .optional(),
  fecha: fechaSchema("La fecha"),
});

/**
 * Edición: el estado NO se edita libremente (cambia por las acciones: baja, reincorporar, nota final
 * y la regularidad automática), por eso `.strict()` rechaza `estado`. La nota final, si viene, pasa
 * por las mismas reglas que PATCH /:id/nota-final; `null` la borra (solo conducción y Administrador).
 */
export const inscripcionUpdateSchema = inscripcionCreateSchema
  .partial()
  .extend({ notaFinal: notaFinalValorSchema.nullable().optional() })
  .strict();

/**
 * PATCH /:id/nota-final: lo único de la inscripción que puede tocar un Docente. `null` borra la nota
 * (solo conducción y Administrador). El estado (Aprobada/Desaprobado) lo calcula el back según el tipo.
 */
export const notaFinalSchema = z.object({ notaFinal: notaFinalValorSchema.nullable() }).strict();

export type InscripcionCreate = z.infer<typeof inscripcionCreateSchema>;
export type InscripcionUpdate = z.infer<typeof inscripcionUpdateSchema>;
