export type Turno = 'Maniana' | 'Tarde' | 'Noche';

export interface Curso {
  id: number;
  nivel: number;
  division: string;
  turno: Turno;
  activo: boolean;
}

export const nombreCurso = (curso: Pick<Curso, 'nivel' | 'division'>): string =>
  `${curso.nivel}° ${curso.division}`;
