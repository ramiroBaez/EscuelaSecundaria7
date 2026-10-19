import { z } from "zod";
import { fechaSchema } from "./common.validation";

/**
 * Esquemas de validación (Zod) para la entidad AsignacionHoraria.
 * Basado en prisma/schema.prisma. Se omite el id autoincremental.
 *
 * Las reglas que dependen del tipo de cargo (cursos solo para Preceptor, al
 * menos un bloque para Profesor, un único preceptor vigente por curso) se
 * validan en el service, porque en una edición parcial hay que combinarlas con
 * lo que ya está guardado.
 */
const idsSchema = (campo: string) =>
  z.array(
    z
      .number(`Cada id de ${campo} debe ser un número`)
      .int(`Cada id de ${campo} debe ser un número entero`)
      .positive("Debe ser un número positivo"),
    `${campo} debe ser una lista de ids`,
  );

const asignacionHorariaBaseSchema = z.object({
  personalId: z
    .number("El personalId debe ser un número")
    .int("El personalId debe ser un número entero")
    .positive("Debe ser un número positivo"),
  tipoCargo: z.enum(
    [
      "Auxiliar",
      "Directivo",
      "EMATP",
      "Preceptor",
      "Profesor",
      "Prosecretario",
      "Secretario",
      "Vicedirectivo",
    ],
    "El tipo de cargo no es válido",
  ),
  situacionRevista: z.enum(
    ["Titular", "Provisional", "Suplente", "TitularInterino", "ServicioProvisorio"],
    "La situación de revista no es válida",
  ),
  fechaIni: fechaSchema("La fecha de inicio"),
  // null o ausente = asignación vigente, todavía sin fecha de fin.
  fechaFin: fechaSchema("La fecha de fin").nullable().optional(),
  // Cobertura: id de la asignación del titular que esta asignación (suplente) cubre.
  titularId: z
    .number("El titularId debe ser un número")
    .int("El titularId debe ser un número entero")
    .positive("Debe ser un número positivo")
    .nullable()
    .optional(),
  // Bloques que ocupa. En un Profesor determinan qué dicta: el curso y la
  // materia salen de la cursada de cada bloque.
  bloqueHorarioIds: idsSchema("bloqueHorarioIds").optional(),
  // Solo en asignaciones de Preceptor: cursos que supervisa.
  cursoIds: idsSchema("cursoIds").optional(),
});

const fechasEnOrden = (
  datos: { fechaIni?: string; fechaFin?: string | null },
  ctx: z.RefinementCtx,
) => {
  if (datos.fechaIni && datos.fechaFin && datos.fechaFin < datos.fechaIni) {
    ctx.addIssue({
      code: "custom",
      path: ["fechaFin"],
      message: "La fecha de fin no puede ser anterior a la fecha de inicio",
    });
  }
};

export const asignacionHorariaCreateSchema = asignacionHorariaBaseSchema.superRefine(fechasEnOrden);

export const asignacionHorariaUpdateSchema = asignacionHorariaBaseSchema.partial().superRefine(fechasEnOrden);

export type AsignacionHorariaCreate = z.infer<typeof asignacionHorariaCreateSchema>;
export type AsignacionHorariaUpdate = z.infer<typeof asignacionHorariaUpdateSchema>;
