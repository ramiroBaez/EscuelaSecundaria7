import type { Permiso } from './Permiso';
import type { Usuario } from './Usuario';

export interface Rol {
  id: number;
  nombre: string;
}

export interface RolDetalle extends Rol {
  permisos: Permiso[];
  usuarios: Usuario[];
}
