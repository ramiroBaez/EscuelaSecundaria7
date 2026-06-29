import { z } from 'zod';

export const estadoEstudianteSchema = z.enum(['regular', 'egresado', 'libre', 'desertor']);

export const contactoEmergenciaSchema = z.object({
  nombre:   z.string().min(1, 'El nombre es obligatorio'),
  apellido: z.string().min(1, 'El apellido es obligatorio'),
  cuil:     z.string().regex(/^\d{2}-\d{7,8}-\d$/, 'Formato inválido. Usá XX-XXXXXXXX-X'),
  mail:     z.string().min(1, 'El email es obligatorio')
              .regex(
                /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/,
                'Email inválido'
              ),
  telefono: z.string().min(1, 'El teléfono es obligatorio'),
});
export type EstadoEstudiante = z.infer<typeof estadoEstudianteSchema>;

export const estudianteSchema = z.object({
  apellido: z
    .string()
    .min(1, 'El apellido es obligatorio')
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/, 'Solo se permiten letras'),

  nombre: z
    .string()
    .min(1, 'El nombre es obligatorio')
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/, 'Solo se permiten letras'),

  cuil: z
    .string()
    .min(1, 'El CUIL es obligatorio')
    .regex(/^\d{2}-\d{7,8}-\d$/, 'Formato inválido. Usá XX-XXXXXXXX-X'),

  fecha_nacimiento: z
    .string()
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
    .min(1, 'El folio es obligatorio')
    .regex(/^\d+$/, 'Solo se permiten números'),

  legajo: z
    .string()
    .min(1, 'El legajo es obligatorio')
    .regex(/^\d+$/, 'Solo se permiten números'),

  libro: z
    .string()
    .min(1, 'El libro es obligatorio')
    .regex(/^\d+$/, 'Solo se permiten números'),

  nacionalidad: z
    .string()
    .min(1, 'La nacionalidad es obligatoria')
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/, 'Solo se permiten letras'),
});

export type EstudianteFormData = z.infer<typeof estudianteSchema>;
