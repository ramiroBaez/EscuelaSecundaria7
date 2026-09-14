import { z } from 'zod';

export const usuarioSchema = z.object({
  contrasenia: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres'),
});
