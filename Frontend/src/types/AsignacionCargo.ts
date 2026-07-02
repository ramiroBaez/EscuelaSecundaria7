export type TipoCargo =
  | 'Directivo'
  | 'EMATP'
  | 'Preceptor'
  | 'Profesor'
  | 'Prosecretario'
  | 'Secretario'
  | 'Vicedirectivo';

export type SituacionRevista =
  | 'Titular'
  | 'Provisional'
  | 'Suplente'
  | 'Titular Interino'
  | 'Servicio Provisorio';

export interface AsignacionCargo {
  id: string;
  personalId: string;
  tipo: TipoCargo;
  situacionRevista: SituacionRevista;
  fechaIni: string;
  /** Vacío mientras el cargo sigue vigente. */
  fechaFin: string;
}
