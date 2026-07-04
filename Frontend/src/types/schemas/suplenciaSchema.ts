import { z } from 'zod';

// La asignación horaria a cubrir es implícita (la de la licencia); acá solo se define
// quién la cubre y por cuánto tiempo.
export const suplenciaSchema = z
  .object({
    personalSuplenteId: z.string().min(1, 'El docente suplente es obligatorio'),
    fechaIni: z.string().min(1, 'La fecha de inicio es obligatoria'),
    fechaFin: z.string().min(1, 'La fecha de fin es obligatoria'),
  })
  .refine(data => data.fechaFin > data.fechaIni, {
    message: 'La fecha de fin debe ser posterior a la fecha de inicio',
    path: ['fechaFin'],
  });

export type SuplenciaFormData = z.infer<typeof suplenciaSchema>;
