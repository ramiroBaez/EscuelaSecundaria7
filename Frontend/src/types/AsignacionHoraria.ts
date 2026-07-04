// La situación de revista se define por asignación horaria (no por cargo): un mismo
// profesor puede ser, por ejemplo, titular en una cursada y suplente en otra a la vez.
export type SituacionRevista =
  | 'Titular'
  | 'Provisional'
  | 'Suplente'
  | 'Titular Interino'
  | 'Servicio Provisorio';

export interface AsignacionHoraria {
  id: number;
  personalId: string;
  bloqueHorarioId: number;
  situacionRevista: SituacionRevista;
  fechaIni: string;
  /** Vacío mientras la asignación sigue vigente. */
  fechaFin: string;
}
