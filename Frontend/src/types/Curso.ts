export type Turno = 'Maniana' | 'Tarde' | 'Noche';

export interface Curso {
  id: number;
  nivel: number;
  nombre: string;
  turno: Turno;
  activo: boolean;
  // Solo los cursos de 4to a 6to año pertenecen a una orientación.
  orientacionId?: number;
}

export const nombreCurso = (curso: Pick<Curso, 'nivel' | 'nombre'>): string =>
  `${curso.nivel}° ${curso.nombre}`;
