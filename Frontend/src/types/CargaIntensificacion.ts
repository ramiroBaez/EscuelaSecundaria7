import type { Inscripcion } from './Inscripcion';
import type { PeriodoCarga } from './PeriodoCarga';

export interface CargaIntensificacion {
  id: number;
  inscripcionId: number;
  periodoCargaId: number;
  calificacionFinal: number | null;
  inasistencias: number | null;
  inscripcion: Inscripcion;
  periodoCarga: PeriodoCarga;
}
