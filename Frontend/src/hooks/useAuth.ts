import { createContext, useContext } from 'react';
import type { UsuarioAutenticado } from '../types/Auth';

export interface AuthContextValue {
  usuarioActual: UsuarioAutenticado | null;
  personalIdActual: number | null;
  tienePermiso: (codigo: string) => boolean;
  login: (usuario: UsuarioAutenticado, token: string) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue>({
  usuarioActual: null,
  personalIdActual: null,
  tienePermiso: () => false,
  login: () => {},
  logout: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}
