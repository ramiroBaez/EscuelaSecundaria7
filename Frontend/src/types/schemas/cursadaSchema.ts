import { z } from 'zod';

export const cursadaSchema = z.object({
  materiaId: z.string().trim().min(1, 'La materia es obligatoria'),

  aulaId: z.string().trim().min(1, 'El aula es obligatoria'),

  tipo: z.enum(['Curricular', 'Extracurricular'], 'El tipo de cursada es obligatorio'),
});

export type CursadaFormData = z.infer<typeof cursadaSchema>;
