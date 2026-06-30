export interface EstudianteListado {
  legajo: number;
  apellido: string;
  nombre: string;
  estado_estudiante: 'egresado' | 'libre' | 'regular' | 'desertor';
}
