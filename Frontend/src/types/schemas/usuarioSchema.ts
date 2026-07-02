import { z } from 'zod';
import { SOLO_LETRAS, EMAIL_REGEX, SOLO_NUMEROS, CUIL_REGEX } from '../../constants/regexPatterns';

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

  dni: z
    .string()
    .min(1, 'El DNI es obligatorio')
    .regex(SOLO_NUMEROS, 'Solo se permiten números')
    .refine(val => val.length >= 7 && val.length <= 8, 'El DNI debe tener entre 7 y 8 dígitos'),

  cuil: z
    .string()
    .regex(CUIL_REGEX, 'Formato inválido. Usá XX-XXXXXXXX-X'),

  telefono: z
    .string()
    .min(1, 'El teléfono es obligatorio')
    .regex(SOLO_NUMEROS, 'Solo se permiten números'),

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
