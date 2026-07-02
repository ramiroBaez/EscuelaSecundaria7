export type NivelPermiso = 'Lectura' | 'Modificacion' | 'Eliminacion';

export interface Permiso {
  id: string;
  modulo: string;
  nivel: NivelPermiso;
}
