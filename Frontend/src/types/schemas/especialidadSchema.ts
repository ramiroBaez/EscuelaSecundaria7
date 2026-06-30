import { z } from 'zod';

export const especialidadSchema = z.object({
  nombre: z
    .string()
    .min(1, 'El nombre es obligatorio'),
});

export type EspecialidadFormData = z.infer<typeof especialidadSchema>;
