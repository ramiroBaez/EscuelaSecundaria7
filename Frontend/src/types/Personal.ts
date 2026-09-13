import type { Persona } from './Persona';
import type { AsignacionHoraria } from './AsignacionHoraria';
import type { MesasDeExamen } from './MesasDeExamen';
import type { Usuario } from './Usuario';

export interface Personal extends Persona {
  id: number;
  fechaIngreso: string;
}

export interface PersonalDetalle extends Personal {
  asignaciones: AsignacionHoraria[];
  mesasDeExamen: MesasDeExamen[];
  usuario: Usuario | null;
}
