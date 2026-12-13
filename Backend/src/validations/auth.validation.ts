import { z } from "zod";
import { emailSchema } from "./common.validation";
import { contraseniaSchema } from "./usuario.validation";

/**
 * Esquemas de validación (Zod) para el módulo de autenticación.
 *
 * Usuario no tiene email propio en el schema: el email identifica al Personal
 * asociado (Personal.email es @unique).
 */

/** Credenciales de inicio de sesión. */
export const loginSchema = z.object({
  email: emailSchema,
  // A propósito NO se exige min(8) acá: la política de longitud se valida al
  // CREAR la contraseña, no al usarla. Pedirla en el login solo delataría el
  // formato de las contraseñas válidas ante quien esté probando credenciales.
  contrasenia: z
    .string("La contraseña debe ser texto")
    .min(1, "La contraseña es obligatoria"),
});

/**
 * Alta de Usuario para un Personal que YA existe en la institución.
 * `roles` viaja por nombre (Rol.nombre es @unique).
 */
export const registerSchema = z.object({
  email: emailSchema,
  // Sin .trim(): el login no lo hace, así que una contraseña con espacios en los
  // bordes quedaría guardada distinta de la que se tipea al ingresar.
  contrasenia: z
    .string("La contraseña debe ser texto")
    .min(8, "La contraseña debe tener al menos 8 caracteres"),
  roles: z
    .array(z.string("Cada rol debe ser texto").trim().min(1, "El nombre del rol es obligatorio"))
    .min(1, "Debe indicar al menos un rol"),
});

/** Datos de contacto que el propio usuario puede editar de su Personal. */
export const perfilUpdateSchema = z
  .object({
    email: emailSchema,
    telefono: z
      .string("El teléfono debe ser texto")
      .trim()
      .regex(/^\d+$/, "El teléfono solo puede tener números"),
  })
  .partial()
  .strict();

/** Preferencias visuales del propio usuario. */
export const preferenciasUpdateSchema = z
  .object({
    temaOscuro: z.boolean("El tema debe ser verdadero o falso"),
    tamanioTexto: z.enum(["normal", "grande", "extra_grande"], {
      error: "El tamaño de texto debe ser normal, grande o extra_grande",
    }),
  })
  .partial()
  .strict()
  .refine((d) => d.temaOscuro !== undefined || d.tamanioTexto !== undefined, "Indicá al menos una preferencia");

/** Cambio de contraseña: exige la actual, así una sesión abandonada no alcanza para cambiarla. */
export const cambiarContraseniaSchema = z.object({
  contraseniaActual: z.string("La contraseña actual debe ser texto").min(1, "La contraseña actual es obligatoria"),
  contraseniaNueva: contraseniaSchema,
});

/** Pedido del enlace para restablecer la contraseña. */
export const olvideContraseniaSchema = z.object({ email: emailSchema });

/** El token se valida contra la base: acá solo se acota el tamaño. */
export const restablecerContraseniaSchema = z.object({
  token: z.string("El token debe ser texto").min(1, "El token es obligatorio").max(200, "El token no es válido"),
  newPassword: contraseniaSchema,
});

export type PreferenciasUpdate = z.infer<typeof preferenciasUpdateSchema>;
export type PerfilUpdate = z.infer<typeof perfilUpdateSchema>;
export type CambiarContrasenia = z.infer<typeof cambiarContraseniaSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
