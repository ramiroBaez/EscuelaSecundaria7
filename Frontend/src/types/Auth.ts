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
  preferencias: PreferenciasUsuario;
}

/** Preferencias visuales guardadas en el usuario (la letra viaja con guion bajo: `extra_grande`). */
export interface PreferenciasUsuario {
  temaOscuro: boolean;
  tamanioTexto: 'normal' | 'grande' | 'extra_grande';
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
