import type { Inscripcion } from './Inscripcion';
import type { PeriodoCarga } from './PeriodoCarga';

export type NotaValorativa = 'TEA' | 'TEP' | 'TED';

export interface CargaValorativa {
  id: number;
  inscripcionId: number;
  periodoCargaId: number;
  calificacion: NotaValorativa | null;
  inasistencias: number | null;
  inscripcion: Inscripcion;
  periodoCarga: PeriodoCarga;
}
