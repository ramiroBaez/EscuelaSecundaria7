import type { EstadoEstudiante } from './Estudiante';

export interface EstudianteListado {
  id: number;
  apellido: string;
  nombre: string;
  estado: EstadoEstudiante;
}
