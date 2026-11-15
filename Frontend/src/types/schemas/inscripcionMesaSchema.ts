import { z } from 'zod';
import { SOLO_NUMEROS } from '../../constants/regexPatterns';

export const inscripcionMesaSchema = z.object({
  estudianteDni: z
    .string()
    .trim()
    .min(1, 'Seleccioná un egresado'),
});

// La nota se exige solo si el estudiante asistió: si no asistió no hay nota que cargar.
export const notaMesaSchema = z
  .object({
    nota: z.string().trim(),
    asistio: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (!data.asistio) return;
    if (data.nota === '') {
      ctx.addIssue({ code: 'custom', path: ['nota'], message: 'La nota es obligatoria si asistió' });
    } else if (!SOLO_NUMEROS.test(data.nota)) {
      ctx.addIssue({ code: 'custom', path: ['nota'], message: 'Solo se permiten números' });
    } else if (Number(data.nota) < 1 || Number(data.nota) > 10) {
      ctx.addIssue({ code: 'custom', path: ['nota'], message: 'La nota debe ser entre 1 y 10' });
    }
  });

export type InscripcionMesaFormData = z.infer<typeof inscripcionMesaSchema>;
export type NotaMesaFormData = z.infer<typeof notaMesaSchema>;
