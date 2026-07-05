import { z } from 'zod';

export const licenciaSchema = z
  .object({
    asignacionHorariaId: z.string().min(1, 'La asignación horaria es obligatoria'),
    estado: z.string().min(1, 'El estado es obligatorio'),
    motivo: z.string().min(1, 'El motivo es obligatorio'),
    fechaIni: z.string().min(1, 'La fecha de inicio es obligatoria'),
    fechaFin: z.string().min(1, 'La fecha de fin es obligatoria'),
  })
  .refine(data => data.fechaFin >= data.fechaIni, {
    message: 'La fecha de fin no puede ser anterior a la fecha de inicio',
    path: ['fechaFin'],
  });

export type LicenciaFormData = z.infer<typeof licenciaSchema>;
