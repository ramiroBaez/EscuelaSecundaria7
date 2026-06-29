export interface Usuario {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  rol: string;
  estado: 'activo' | 'inactivo';
}
