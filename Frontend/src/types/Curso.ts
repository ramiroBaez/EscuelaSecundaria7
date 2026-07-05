export type Turno = 'Maniana' | 'Tarde' | 'Noche';

export interface Curso {
  id: number;
  nivel: number;
  division: string;
  turno: Turno;
  activo: boolean;
  // Solo los cursos de 4to a 6to año pertenecen a una especialidad.
  especialidadId?: number;
}

export const nombreCurso = (curso: Pick<Curso, 'nivel' | 'division'>): string =>
  `${curso.nivel}° ${curso.division}`;
