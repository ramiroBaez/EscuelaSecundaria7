import { z } from 'zod';
import { SOLO_NUMEROS } from '../../constants/regexPatterns';

// Si la materia se dicta como curricular o extracurricular lo define cada Cursada, no la Materia.
export const materiaSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, 'El nombre es obligatorio'),

  nivel: z
    .string()
    .trim()
    .min(1, 'El nivel es obligatorio')
    .regex(SOLO_NUMEROS, 'Solo se permiten números')
    .refine(val => Number(val) >= 1 && Number(val) <= 6, 'El nivel debe ser entre 1 y 6'),
});

export type MateriaFormData = z.infer<typeof materiaSchema>;
