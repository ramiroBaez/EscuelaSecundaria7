import { z } from "zod";

const idPositivo = (campo: string) =>
  z.coerce
    .number(`${campo} debe ser un número`)
    .int(`${campo} debe ser un número entero`)
    .positive(`${campo} debe ser un número positivo`)
    .max(2147483647, `${campo} es demasiado grande`);

/** Params de GET /reportes/totalizadora/:cursoId */
export const cursoIdParamSchema = z.object({ cursoId: idPositivo("El cursoId") });

/** Params de GET /reportes/boletin/:dni y /certificado/:dni */
export const dniParamSchema = z.object({ dni: idPositivo("El dni") });

/** Query opcional: sin ciclo lectivo se usa el actual. */
export const cicloQuerySchema = z.object({ cicloLectivoId: idPositivo("El cicloLectivoId").optional() });

export type CicloQuery = z.infer<typeof cicloQuerySchema>;
