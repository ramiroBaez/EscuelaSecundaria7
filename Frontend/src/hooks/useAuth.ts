import { createContext, useContext } from "react";
import type { Credenciales, UsuarioAutenticado } from "../types/Auth";
import type { RolSistema } from "../constants/roles";

export interface AuthContextValue {
  usuarioActual: UsuarioAutenticado | null;
  personalIdActual: number | null;
  /** Mientras es `true`, todavía no se sabe si el token guardado es válido. */
  cargando: boolean;
  estaAutenticado: boolean;
  /** `true` si el usuario logueado tiene alguno de los roles pasados. */
  tieneRol: (...roles: RolSistema[]) => boolean;
  /** `true` si el usuario logueado tiene el código de permiso (ver `constants/permisos.ts`). */
  tienePermiso: (codigo: string) => boolean;
  login: (credenciales: Credenciales) => Promise<void>;
  logout: () => void;
  actualizarUsuarioActual?: (cambios: Partial<UsuarioAutenticado>) => void;
}

export const AuthContext = createContext<AuthContextValue>({
  usuarioActual: null,
  personalIdActual: null,
  cargando: false,
  estaAutenticado: false,
  tieneRol: () => false,
  tienePermiso: () => false,
  login: async () => {},
  logout: () => {},
  actualizarUsuarioActual: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}
