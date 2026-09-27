import type { RolSistema } from "../constants/roles";

/** Identidad devuelta por POST /api/auth/login (y GET /api/auth/yo). */
export interface UsuarioAutenticado {
  id: number;
  personalId: number;
  email: string;
  nombre: string;
  apellido: string;
  roles: RolSistema[];
  permisos: string[];
}

/** Body que espera POST /api/auth/login. */
export interface Credenciales {
  email: string;
  password: string;
}

/** Respuesta de POST /api/auth/login. */
export interface RespuestaLogin {
  token: string;
  usuario: UsuarioAutenticado;
}

/**
 * Estado de la sesión mientras se rehidrata desde el token guardado.
 * `cargando`: todavía no se sabe si el token es válido (bloquea PrivateRoute).
 * `autenticado` / `anonimo`: ya se resolvió.
 */
export type EstadoSesion = "cargando" | "autenticado" | "anonimo";
