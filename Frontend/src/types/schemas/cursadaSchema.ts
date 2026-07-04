import { z } from 'zod';
import { SOLO_NUMEROS } from '../../constants/regexPatterns';

export const cursadaSchema = z.object({
  materiaId: z.string().min(1, 'La materia es obligatoria'),

  aulaId: z.string().min(1, 'El aula es obligatoria'),

  tipo: z.string().min(1, 'El tipo de cursada es obligatorio'),

  cantidadClases: z
    .string()
    .min(1, 'La cantidad de clases es obligatoria')
    .regex(SOLO_NUMEROS, 'Solo se permiten números')
    .refine(val => Number(val) > 0, 'La cantidad de clases debe ser mayor a 0'),
});

export type CursadaFormData = z.infer<typeof cursadaSchema>;
