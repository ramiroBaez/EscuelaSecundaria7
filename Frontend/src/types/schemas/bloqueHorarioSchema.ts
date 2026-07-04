import { z } from 'zod';

export const bloqueHorarioSchema = z
  .object({
    dia: z.string().min(1, 'El día es obligatorio'),
    horaIni: z.string().min(1, 'La hora de inicio es obligatoria'),
    horaFin: z.string().min(1, 'La hora de fin es obligatoria'),
  })
  .refine(data => data.horaFin > data.horaIni, {
    message: 'La hora de fin debe ser posterior a la hora de inicio',
    path: ['horaFin'],
  });

export type BloqueHorarioFormData = z.infer<typeof bloqueHorarioSchema>;
