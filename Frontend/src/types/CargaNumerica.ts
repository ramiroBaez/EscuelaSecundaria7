import type { Inscripcion } from './Inscripcion';
import type { PeriodoCarga } from './PeriodoCarga';

export interface CargaNumerica {
  id: number;
  inscripcionId: number;
  periodoCargaId: number;
  calificacion: number | null;
  inasistencias: number | null;
  inscripcion: Inscripcion;
  periodoCarga: PeriodoCarga;
}
