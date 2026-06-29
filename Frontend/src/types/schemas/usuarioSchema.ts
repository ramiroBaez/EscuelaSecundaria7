import { z } from 'zod';

const soloLetras = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/;
const emailRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

export const usuarioSchema = z.object({
  apellido: z
    .string()
    .min(1, 'El apellido es obligatorio')
    .regex(soloLetras, 'Solo se permiten letras'),

  nombre: z
    .string()
    .min(1, 'El nombre es obligatorio')
    .regex(soloLetras, 'Solo se permiten letras'),

  email: z
    .string()
    .min(1, 'El email es obligatorio')
    .regex(emailRegex, 'Email inválido'),

  rol: z
    .string()
    .min(1, 'El rol es obligatorio'),

  estado: z.enum(['activo', 'inactivo']),
});

export const rolNombreSchema = z.object({
  nombre: z
    .string()
    .min(1, 'El nombre es obligatorio')
    .regex(soloLetras, 'Solo se permiten letras'),
});
