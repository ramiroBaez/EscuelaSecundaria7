import { z } from 'zod';

export const loginSchema = z.object({
    email: z.email('Ingresá un email válido'),
    password: z
        .string()
        .trim()
        .min(1, 'La contraseña es obligatoria'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

