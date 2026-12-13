import { z } from 'zod';

export const olvideContraseniaSchema = z.object({
  email: z.email('Ingresá un email válido'),
});

export const restablecerContraseniaSchema = z
  .object({
    // Misma política que el backend (`contraseniaSchema`).
    contrasenia: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
    confirmacion: z.string().min(1, 'Repetí la contraseña'),
  })
  .refine((datos) => datos.contrasenia === datos.confirmacion, {
    error: 'Las contraseñas no coinciden',
    path: ['confirmacion'],
  });

export type OlvideContraseniaFormData = z.infer<typeof olvideContraseniaSchema>;
export type RestablecerContraseniaFormData = z.infer<typeof restablecerContraseniaSchema>;
