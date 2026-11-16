import { apiFetch } from "./api";
import type { Credenciales, PreferenciasUsuario, RespuestaLogin, UsuarioAutenticado } from "../types/Auth";

/**
 * Único lugar que conoce los endpoints de autenticación. `Login.tsx` y
 * `AuthContext` no arman URLs ni body de fetch a mano: llaman a estas
 * funciones, que además mapean `password` -> `contrasenia` (nombre que
 * espera el backend).
 */
export function iniciarSesion(credenciales: Credenciales): Promise<RespuestaLogin> {
  return apiFetch<RespuestaLogin>("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: credenciales.email,
      contrasenia: credenciales.password,
    }),
  });
}

/** Identidad y permisos efectivos del token guardado. Usado para rehidratar la sesión. */
export function obtenerIdentidad(): Promise<UsuarioAutenticado> {
  return apiFetch<UsuarioAutenticado>("/auth/yo");
}

/** Guarda las preferencias visuales del usuario autenticado (tema y/o tamaño de letra). */
export function guardarPreferencias(preferencias: Partial<PreferenciasUsuario>): Promise<PreferenciasUsuario> {
  return apiFetch<PreferenciasUsuario>("/auth/yo/preferencias", {
    method: "PUT",
    body: JSON.stringify(preferencias),
  });
}
