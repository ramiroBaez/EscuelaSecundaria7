import { z } from "zod";

const id = (campo: string) =>
  z.coerce
    .number(`${campo} debe ser un número`)
    .int(`${campo} debe ser un número entero`)
    .positive(`${campo} debe ser un número positivo`)
    .max(2147483647, `${campo} es demasiado grande`);

const q = z.string().max(100, "La búsqueda es demasiado larga").optional();
const activo = z.enum(["activo", "inactivo"], { error: "Debe ser activo o inactivo" }).optional();

export const exportarTotalizadoraSchema = z.strictObject({
  cursoId: id("El cursoId"),
  cicloLectivoId: id("El cicloLectivoId").optional(),
  q,
});
export const exportarBoletinSchema = z.strictObject({
  dni: id("El dni"),
  cicloLectivoId: id("El cicloLectivoId").optional(),
});
export const exportarMetricasSchema = z.strictObject({ cicloLectivoId: id("El cicloLectivoId").optional() });
export const exportarEstudiantesSchema = z.strictObject({
  q,
  estado: z.enum(["Regular", "Libre", "Desertor", "Egresado"], { error: "Estado inválido" }).optional(),
  activo,
});
export const exportarPersonalSchema = z.strictObject({
  q,
  docencia: z.enum(["docente", "no-docente"], { error: "Docencia inválida" }).optional(),
  estado: activo,
});
export const exportarMatriculadosSchema = z.strictObject({ cursoId: id("El cursoId"), q });
export const exportarInscriptosCursadaSchema = z.strictObject({ cursadaId: id("El cursadaId") });
export const exportarInscriptosMesaSchema = z.strictObject({ mesaId: id("El mesaId") });
export const exportarIntensificacionesSchema = z.strictObject({ cursoId: id("El cursoId").optional(), q });
