import { z } from 'zod';

export const matriculaSchema = z.object({
  cursoId: z.string().min(1, 'El curso es obligatorio'),
  fecha:   z.string().min(1, 'La fecha es obligatoria'),
});

export type MatriculaFormData = z.infer<typeof matriculaSchema>;
