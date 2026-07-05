import { z } from 'zod';

export const inscripcionSchema = z.object({
  tipo: z.string().min(1, 'El tipo de inscripción es obligatorio'),
});

export type InscripcionFormData = z.infer<typeof inscripcionSchema>;
