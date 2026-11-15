import { z } from 'zod';

export const periodoCargaSchema = z
  .object({
    descripcion: z
      .string()
      .trim()
      .min(1, 'La descripción es obligatoria'),

    tipo: z.enum(['Numerica', 'Valorativa', 'Intensificacion'], 'El tipo es obligatorio'),

    fechaIni: z
      .string()
      .trim()
      .min(1, 'La fecha de inicio es obligatoria'),

    fechaFin: z
      .string()
      .trim()
      .min(1, 'La fecha de fin es obligatoria'),
  })
  .refine(data => data.fechaFin > data.fechaIni, {
    error: 'La fecha de fin debe ser posterior a la fecha de inicio',
    path: ['fechaFin'],
  });

export type PeriodoCargaFormData = z.infer<typeof periodoCargaSchema>;
