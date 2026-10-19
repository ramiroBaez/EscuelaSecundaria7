import type { Estudiante } from './Estudiante';
import type { Curso } from './Curso';
import type { CicloLectivo } from './CicloLectivo';

export interface Matricula {
  id: number;
  estudianteDni: number;
  cursoId: number;
  cicloLectivoId: number;
  fecha: string;
  estudiante: Estudiante;
  curso: Curso;
  cicloLectivo: CicloLectivo;
}
