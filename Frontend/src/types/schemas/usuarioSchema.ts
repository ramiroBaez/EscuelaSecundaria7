import { z } from 'zod';

export const usuarioSchema = z.object({
  contrasenia: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres'),
});

export const crearUsuarioSchema = (modoEdicion: boolean, requierePersonal: boolean) =>
  z.object({
    personalId: requierePersonal
      ? z.string().min(1, 'Seleccioná una persona')
      : z.string(),
    rolIds: z
      .array(z.number())
      .min(1, 'Seleccioná al menos un rol'),
    contrasenia: modoEdicion
      ? z
          .string()
          .refine(
            v => v === '' || v.length >= 8,
            'La contraseña debe tener al menos 8 caracteres',
          )
      : z
          .string()
          .min(8, 'La contraseña debe tener al menos 8 caracteres'),
  });
