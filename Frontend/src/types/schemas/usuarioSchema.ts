import { z } from 'zod';
import { SOLO_LETRAS, EMAIL_REGEX } from '../../constants/regexPatterns';

export const usuarioSchema = z.object({
  apellido: z
    .string()
    .min(1, 'El apellido es obligatorio')
    .regex(SOLO_LETRAS, 'Solo se permiten letras'),

  nombre: z
    .string()
    .min(1, 'El nombre es obligatorio')
    .regex(SOLO_LETRAS, 'Solo se permiten letras'),

  email: z
    .string()
    .min(1, 'El email es obligatorio')
    .regex(EMAIL_REGEX, 'Email inválido'),

  rol: z
    .string()
    .min(1, 'El rol es obligatorio'),

  estado: z.enum(['activo', 'inactivo']),
});

export const rolNombreSchema = z.object({
  nombre: z
    .string()
    .min(1, 'El nombre es obligatorio')
    .regex(SOLO_LETRAS, 'Solo se permiten letras'),
});
