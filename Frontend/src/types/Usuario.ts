import type { Personal } from './Personal';
import type { Rol } from './Rol';

export interface Usuario {
  id: number;
  personalId: number;
  activo: boolean;
  personal: Personal;
  roles?: Rol[];
}

export interface UsuarioDetalle extends Usuario {
  roles: Rol[];
}
