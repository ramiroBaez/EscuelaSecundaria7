import { z } from 'zod';

export const cicloLectivoSchema = z
  .object({
    fechaIni: z.string().trim().min(1, 'La fecha de inicio es obligatoria'),
    fechaFin: z.string().trim().min(1, 'La fecha de fin es obligatoria'),
  })
  .refine(data => data.fechaFin > data.fechaIni, {
    error: 'La fecha de fin debe ser posterior a la fecha de inicio',
    path: ['fechaFin'],
  });

export type CicloLectivoFormData = z.infer<typeof cicloLectivoSchema>;
