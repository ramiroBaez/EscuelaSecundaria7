import type { Curso } from './Curso';
import type { Materia } from './Materia';
import type { Aula } from './Aula';
import type { CicloLectivo } from './CicloLectivo';
import type { BloqueHorario } from './BloqueHorario';
import type { Inscripcion } from './Inscripcion';

export type TipoCursada = 'Curricular' | 'Extracurricular';

export interface Cursada {
  id: number;
  cantidadClases: number;
  tipo: TipoCursada;
  cursoId: number;
  materiaId: number;
  aulaId: number;
  cicloLectivoId: number;
  curso: Curso;
  materia: Materia;
  aula: Aula;
  cicloLectivo: CicloLectivo;
}

export interface CursadaDetalle extends Cursada {
  bloquesHorarios: BloqueHorario[];
  inscripciones: Inscripcion[];
  inscripcionesIntensifica: Inscripcion[];
}
