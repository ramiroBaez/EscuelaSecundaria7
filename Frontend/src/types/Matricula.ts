import type { Estudiante } from './Estudiante';
import type { Curso } from './Curso';

export interface Matricula {
  id: number;
  estudianteDni: number;
  cursoId: number;
  fecha: string;
  estudiante: Estudiante;
  curso: Curso;
}
