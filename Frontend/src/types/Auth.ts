/** Identidad devuelta por POST /api/auth/login (y GET /api/auth/yo). */
export interface UsuarioAutenticado {
  id: number;
  personalId: number;
  email: string;
  nombre: string;
  apellido: string;
  roles: string[];
  permisos: string[];
}
