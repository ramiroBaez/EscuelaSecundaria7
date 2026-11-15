import { z } from "zod";

/**
 * Esquemas de validación (Zod) para la entidad Usuario.
 *
 * NO hay esquema de alta: un Usuario sin roles viola la multiplicidad `1..*` del
 * dominio. El alta se hace con `POST /api/auth/register` (con roles) o junto con
 * el Personal (`POST /api/personal` con `usuario`). Tampoco se puede cambiar el
 * `personalId` de un usuario existente: la relación Usuario-Personal es 1:1 fija.
 */
export const contraseniaSchema = z
  .string("La contraseña debe ser texto")
  .min(8, "La contraseña debe tener al menos 8 caracteres");

export const usuarioUpdateSchema = z
  .object({
    activo: z.boolean("El campo activo debe ser verdadero o falso"),
    contrasenia: contraseniaSchema,
    rolIds: z
      .array(
        z
          .number("Cada rolId debe ser un número")
          .int("Cada rolId debe ser un número entero")
          .positive("Cada rolId debe ser un número positivo"),
      )
      .min(1, "Debe indicar al menos un rol"),
  })
  .partial()
  .strict();

export type UsuarioUpdate = z.infer<typeof usuarioUpdateSchema>;
