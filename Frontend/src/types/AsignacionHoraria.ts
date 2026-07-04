export interface AsignacionHoraria {
  id: number;
  personalId: string;
  bloqueHorarioId: number;
  fechaIni: string;
  /** Vacío mientras la asignación sigue vigente. */
  fechaFin: string;
}
