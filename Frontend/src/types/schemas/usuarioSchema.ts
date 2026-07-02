import { z } from 'zod';
import { SOLO_LETRAS } from '../../constants/regexPatterns';

export const usuarioSchema = z.object({
  rol: z
    .string()
    .min(1, 'El rol es obligatorio'),
});

export const rolNombreSchema = z.object({
  nombre: z
    .string()
    .min(1, 'El nombre es obligatorio')
    .regex(SOLO_LETRAS, 'Solo se permiten letras'),
});
