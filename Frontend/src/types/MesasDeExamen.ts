import type { Materia } from './Materia';
import type { Personal } from './Personal';
import type { CicloLectivo } from './CicloLectivo';
import type { InscripcionMesa } from './InscripcionMesa';

export interface MesasDeExamen {
  id: number;
  materiaId: number;
  personalId: number;
  cicloLectivoId: number;
  fecha: string;
  hora: string;
  cupo: number;
  materia: Materia;
  personal: Personal;
  cicloLectivo: CicloLectivo;
}

export interface MesasDeExamenDetalle extends MesasDeExamen {
  inscripciones: InscripcionMesa[];
}
