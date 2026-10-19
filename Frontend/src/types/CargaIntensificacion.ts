import type { Inscripcion } from './Inscripcion';
import type { PeriodoCarga } from './PeriodoCarga';

export interface CargaIntensificacion {
  id: number;
  inscripcionId: number;
  periodoCargaId: number;
  calificacionFinal: number;
  inscripcion: Inscripcion;
  periodoCarga: PeriodoCarga;
}
