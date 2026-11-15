import type { Cursada } from './Cursada';
import type { AsignacionHoraria } from './AsignacionHoraria';

export type DiaSemana = 'Lunes' | 'Martes' | 'Miercoles' | 'Jueves' | 'Viernes' | 'Sabado';

export interface BloqueHorario {
  id: number;
  /** null cuando el bloque es un horario laboral (cargos no docentes), sin cursada asociada. */
  cursadaId: number | null;
  cursada: Cursada | null;
  dia: DiaSemana;
  horaIni: string;
  horaFin: string;
}

export interface BloqueHorarioDetalle extends BloqueHorario {
  asignaciones: AsignacionHoraria[];
}

/** Etiqueta con tilde de cada día (el valor guardado no la lleva: `Miercoles`, `Sabado`). */
export const diaLabel = (dia: DiaSemana): string =>
  dia === 'Miercoles' ? 'Miércoles' : dia === 'Sabado' ? 'Sábado' : dia;

export const nombreBloqueHorario = (bloque: Pick<BloqueHorario, 'dia' | 'horaIni' | 'horaFin'>): string =>
  `${diaLabel(bloque.dia)} ${bloque.horaIni}–${bloque.horaFin}`;
