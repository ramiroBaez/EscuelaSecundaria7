import { z } from 'zod';

const camposFecha = {
  fechaIni: z.string().min(1, 'La fecha de inicio es obligatoria'),
  fechaFin: z.string().min(1, 'La fecha de fin es obligatoria'),
};

// La asignación horaria a cubrir es implícita (la de la licencia); acá solo se define
// quién la cubre y por cuánto tiempo. El mensaje del suplente contempla el tipo de cargo
// de la asignación cubierta (ej. "El Preceptor suplente es obligatorio").
export const crearSuplenciaSchema = (tipoCargo?: string) =>
  z
    .object({
      personalSuplenteId: z.string().min(1, `El ${tipoCargo ?? 'docente'} suplente es obligatorio`),
      ...camposFecha,
    })
    .refine(data => data.fechaFin > data.fechaIni, {
      message: 'La fecha de fin debe ser posterior a la fecha de inicio',
      path: ['fechaFin'],
    });

export const suplenciaSchema = crearSuplenciaSchema();

// Cuando se opta por crear un docente nuevo en lugar de elegir uno existente, el
// personalSuplenteId todavía no existe: solo se validan las fechas acá (los datos personales
// se validan aparte con personalSchema, reutilizando la misma lógica del modal de Personal).
export const suplenciaFechasSchema = z
  .object(camposFecha)
  .refine(data => data.fechaFin > data.fechaIni, {
    message: 'La fecha de fin debe ser posterior a la fecha de inicio',
    path: ['fechaFin'],
  });

export type SuplenciaFormData = z.infer<typeof suplenciaSchema>;
