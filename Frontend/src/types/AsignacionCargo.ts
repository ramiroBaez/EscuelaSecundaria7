export type TipoCargo =
  | 'Directivo'
  | 'EMATP'
  | 'Preceptor'
  | 'Profesor'
  | 'Prosecretario'
  | 'Secretario'
  | 'Vicedirectivo';

export interface AsignacionCargo {
  id: string;
  personalId: string;
  tipo: TipoCargo;
  fechaIni: string;
  /** Vacío mientras el cargo sigue vigente. */
  fechaFin: string;
}
