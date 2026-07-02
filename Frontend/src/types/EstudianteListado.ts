import type { EstadoEstudiante } from './Estudiante';

export interface EstudianteListado {
  legajo: number;
  apellido: string;
  nombre: string;
  estado: EstadoEstudiante;
}
