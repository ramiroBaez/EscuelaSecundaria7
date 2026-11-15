import { z } from 'zod';
import { SOLO_LETRAS, SOLO_LETRAS_SIMPLE, CUIL_REGEX, SOLO_NUMEROS } from '../../constants/regexPatterns';

export const contactoEmergenciaSchema = z.object({
  nombre:   z.string().trim().min(1, 'El nombre es obligatorio'),
  apellido: z.string().trim().min(1, 'El apellido es obligatorio'),
  dni:      z
    .string()
    .trim()
    .min(1, 'El DNI es obligatorio')
    .regex(SOLO_NUMEROS, 'Solo se permiten números')
    .refine(val => val.length >= 7 && val.length <= 8, 'El DNI debe tener entre 7 y 8 dígitos'),
  cuil:     z.string().regex(CUIL_REGEX, 'Formato inválido. Usá XX-XXXXXXXX-X'),
  email:    z.string().trim().min(1, 'El email es obligatorio').pipe(z.email('Email inválido')),
  telefono: z.string().trim().min(1, 'El teléfono es obligatorio'),
});

export const estudianteSchema = z.object({
  apellido: z
    .string()
    .trim()
    .min(1, 'El apellido es obligatorio')
    .regex(SOLO_LETRAS, 'Solo se permiten letras'),

  nombre: z
    .string()
    .trim()
    .min(1, 'El nombre es obligatorio')
    .regex(SOLO_LETRAS, 'Solo se permiten letras'),

  dni: z
    .string()
    .trim()
    .min(1, 'El DNI es obligatorio')
    .regex(SOLO_NUMEROS, 'Solo se permiten números')
    .refine(val => val.length >= 7 && val.length <= 8, 'El DNI debe tener entre 7 y 8 dígitos'),

  cuil: z
    .string()
    .regex(CUIL_REGEX, 'Formato inválido. Usá XX-XXXXXXXX-X'),

  email: z
    .string()
    .trim()
    .min(1, 'El email es obligatorio')
    .pipe(z.email('Email inválido')),

  telefono: z
    .string()
    .trim()
    .min(1, 'El teléfono es obligatorio')
    .regex(SOLO_NUMEROS, 'Solo se permiten números'),

  fechaNacimiento: z
    .string()
    .trim()
    .min(1, 'La fecha es obligatoria')
    .refine(val => {
      const fecha = new Date(val + 'T00:00:00');
      if (isNaN(fecha.getTime())) return false;
      const hoy = new Date();
      hoy.setHours(23, 59, 59, 999);
      return fecha <= hoy;
    }, 'La fecha no puede ser futura')
    .refine(val => {
      const fecha = new Date(val + 'T00:00:00');
      const hoy = new Date();
      const edadMinima = new Date(hoy.getFullYear() - 12, hoy.getMonth(), hoy.getDate());
      return fecha <= edadMinima;
    }, 'El estudiante debe tener al menos 12 años'),

  folio: z
    .string()
    .trim()
    .min(1, 'El folio es obligatorio')
    .regex(SOLO_NUMEROS, 'Solo se permiten números'),

  libro: z
    .string()
    .trim()
    .min(1, 'El libro es obligatorio')
    .regex(SOLO_NUMEROS, 'Solo se permiten números'),

  nacionalidad: z
    .string()
    .trim()
    .min(1, 'La nacionalidad es obligatoria')
    .regex(SOLO_LETRAS_SIMPLE, 'Solo se permiten letras'),

  calle: z
    .string()
    .trim()
    .min(1, 'La calle es obligatoria'),

  numero: z
    .string()
    .trim()
    .min(1, 'El número es obligatorio')
    .regex(SOLO_NUMEROS, 'Solo se permiten números')
    .refine(val => Number(val) > 0, 'El número debe ser mayor que 0'),
});

export type EstudianteFormData = z.infer<typeof estudianteSchema>;
